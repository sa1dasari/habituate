package com.habituate.api.habits;

import com.habituate.api.billing.EntitlementService;
import com.habituate.api.checkins.CheckIn;
import com.habituate.api.checkins.CheckInRepository;
import com.habituate.api.checkins.CheckInRequest;
import com.habituate.api.common.DuplicateCheckInException;
import com.habituate.api.common.ForbiddenException;
import com.habituate.api.groups.GroupMember;
import com.habituate.api.groups.GroupMemberRepository;
import com.habituate.api.groups.GroupStreakUpdater;
import com.habituate.api.groups.StreakFreeze;
import com.habituate.api.groups.StreakFreezeRepository;
import com.habituate.api.groups.UserLookupService;
import com.habituate.api.notifications.AppNotification;
import com.habituate.api.notifications.AppNotificationService;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DateTimeException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class HabitService {

    private static final Logger log = LoggerFactory.getLogger(HabitService.class);

    private final HabitRepository habitRepository;
    private final CheckInRepository checkInRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final GroupStreakUpdater groupStreakUpdater;
    private final StreakFreezeRepository streakFreezeRepository;
    private final ShieldAwardService shieldAwardService;
    private final ShieldAwardRepository shieldAwardRepository;
    private final UserLookupService userLookupService;
    private final AppNotificationService appNotificationService;
    private final HabitTowerRepository habitTowerRepository;
    private final HabitTowerService habitTowerService;
    private final EntitlementService entitlementService;

    public HabitService(
            HabitRepository habitRepository,
            CheckInRepository checkInRepository,
            GroupMemberRepository groupMemberRepository,
            GroupStreakUpdater groupStreakUpdater,
            StreakFreezeRepository streakFreezeRepository,
            ShieldAwardService shieldAwardService,
            ShieldAwardRepository shieldAwardRepository,
            UserLookupService userLookupService,
            AppNotificationService appNotificationService,
            HabitTowerRepository habitTowerRepository,
            HabitTowerService habitTowerService,
            EntitlementService entitlementService) {
        this.habitRepository = habitRepository;
        this.checkInRepository = checkInRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.groupStreakUpdater = groupStreakUpdater;
        this.streakFreezeRepository = streakFreezeRepository;
        this.entitlementService = entitlementService;
        this.shieldAwardService = shieldAwardService;
        this.shieldAwardRepository = shieldAwardRepository;
        this.userLookupService = userLookupService;
        this.appNotificationService = appNotificationService;
        this.habitTowerRepository = habitTowerRepository;
        this.habitTowerService = habitTowerService;
    }

    public List<HabitResponse> listHabits(String userId, String timezone) {
        ZoneId zone = resolveZone(timezone);
        return habitRepository.findByUserIdAndArchivedFalseOrderByCreatedAtDesc(userId)
                .stream()
                .map(habit -> toResponse(habit, zone))
                .toList();
    }

    public List<HabitResponse> listArchivedHabits(String userId, String timezone) {
        ZoneId zone = resolveZone(timezone);
        return habitRepository.findByUserIdAndArchivedTrueOrderByUpdatedAtDesc(userId)
                .stream()
                .map(habit -> toResponse(habit, zone))
                .toList();
    }

    /** Falls back to UTC when the client sends no zone or an unparseable one. */
    private ZoneId resolveZone(String timezone) {
        if (timezone == null || timezone.isBlank()) {
            return ZoneOffset.UTC;
        }
        try {
            return ZoneId.of(timezone.trim());
        } catch (DateTimeException ex) {
            return ZoneOffset.UTC;
        }
    }

    /**
     * Recomputes this habit's current/longest streak from its full
     * check-in and freeze history and persists it onto the entity — called
     * at every write that can change which days count (a check-in created
     * or deleted, a freeze applied/removed, a repair), so {@link
     * #toResponse} (the read path behind listHabits()/listArchivedHabits(),
     * called after every single mutation via the mobile client's refresh)
     * can just read the stored value instead of re-scanning the full
     * check-in history — unbounded and ever-growing — for every habit on
     * every single list call. Package-private: PersonalStreakFreezeScheduler
     * calls it too, after its own overnight auto-freeze.
     */
    StreakCalculator.Streaks recomputeAndPersistStreak(Habit habit, ZoneId zone) {
        List<CheckIn> checkIns = checkInRepository.findByUserIdAndHabitIdOrderByOccurredAtAsc(
                habit.getUserId(), habit.getId());
        var frozenDays = streakFreezeRepository.findByHabitId(habit.getId()).stream()
                .map(StreakFreeze::getUsedOnDate)
                .collect(Collectors.toSet());
        StreakCalculator.Streaks streaks = StreakCalculator.compute(checkIns, zone, Instant.now(), frozenDays);
        habit.setCurrentStreak(streaks.current());
        habit.setLongestStreak(streaks.longest());
        habitRepository.save(habit);
        shieldAwardService.awardIfEligible(habit.getUserId(), habit.getId(), streaks.current());
        return streaks;
    }

    private HabitResponse toResponse(Habit habit, ZoneId zone) {
        LocalDate today = Instant.now().atZone(zone).toLocalDate();
        // A single indexed existence check instead of loading every freeze
        // this habit has ever had just to ask "is today one of them".
        boolean shieldedToday = streakFreezeRepository.findByHabitIdAndUsedOnDate(habit.getId(), today).isPresent();
        boolean shieldEligible = habit.getCurrentStreak() >= ShieldAwardService.MILESTONE_INTERVAL;

        // Phase 3d compositing: one cheap indexed lookup per habit (almost
        // always a single open segment, zero closed ones, for every habit
        // that's never been topped out). The check-in history fetch below
        // only runs for the minority of habits that actually have a closed
        // segment to describe — the common case skips it entirely now that
        // it isn't also needed for the streak calc above.
        List<HabitTower> segments = habitTowerRepository.findByHabitIdOrderByStartedAtAsc(habit.getId());
        List<HabitTower> closedSegments = segments.stream().filter(s -> s.getToppedOutAt() != null).toList();
        List<HabitTowerResponse> recentClosedSegments = closedSegments.isEmpty()
                ? List.of()
                : buildRecentClosedSegments(habit, closedSegments);

        boolean shared = groupMemberRepository.findByHabitIdAndStatus(habit.getId(), GroupMember.ACTIVE).isPresent();

        return HabitResponse.from(
                habit, habit.getCurrentStreak(), habit.getLongestStreak(), shieldedToday, shieldEligible,
                closedSegments.size(), recentClosedSegments, shared, habit.getColor());
    }

    private List<HabitTowerResponse> buildRecentClosedSegments(Habit habit, List<HabitTower> closedSegments) {
        List<CheckIn> checkIns = checkInRepository.findByUserIdAndHabitIdOrderByOccurredAtAsc(
                habit.getUserId(), habit.getId());
        return closedSegments.stream()
                .skip(Math.max(0, closedSegments.size() - 1))
                .map(s -> HabitTowerResponse.from(s, countCheckInsInWindow(checkIns, s.getStartedAt(), s.getToppedOutAt())))
                .toList();
    }

    private int countCheckInsInWindow(List<CheckIn> checkIns, Instant start, Instant end) {
        return (int) checkIns.stream()
                .filter(c -> !c.getOccurredAt().isBefore(start) && c.getOccurredAt().isBefore(end))
                .count();
    }

    /**
     * Board 58's combined list: every closed tower segment across the
     * caller's own non-archived habits, newest-finished-first. Unlike
     * {@link HabitResponse#recentClosedSegments()} (capped at 1, for the
     * skyline compositing budget, revised 2026-12-24 from 2 — owner decision)
     * this is the complete history. Scoped to
     * userId only — there is no habitId input, so a caller can only ever
     * see their own rows; an archived habit's segments are excluded on
     * purpose (its finished towers stay reachable through the existing
     * Retired towers list instead).
     */
    public List<FinishedTowerResponse> listFinishedTowers(String userId) {
        List<Habit> activeHabits = habitRepository.findByUserIdAndArchivedFalseOrderByCreatedAtDesc(userId);
        if (activeHabits.isEmpty()) {
            return List.of();
        }
        Map<Long, Habit> habitById = activeHabits.stream()
                .collect(Collectors.toMap(Habit::getId, h -> h));

        List<HabitTower> segments = habitTowerRepository
                .findByHabitIdInAndToppedOutAtIsNotNullOrderByToppedOutAtDesc(new ArrayList<>(habitById.keySet()));

        Map<Long, List<CheckIn>> checkInsByHabit = new HashMap<>();
        List<FinishedTowerResponse> out = new ArrayList<>(segments.size());
        for (HabitTower segment : segments) {
            Habit habit = habitById.get(segment.getHabitId());
            List<CheckIn> checkIns = checkInsByHabit.computeIfAbsent(
                    segment.getHabitId(),
                    id -> checkInRepository.findByUserIdAndHabitIdOrderByOccurredAtAsc(userId, id));
            int floorCount = countCheckInsInWindow(checkIns, segment.getStartedAt(), segment.getToppedOutAt());
            out.add(FinishedTowerResponse.from(segment, habit, floorCount));
        }
        return out;
    }

    private HabitResponse toResponse(Habit habit) {
        return toResponse(habit, ZoneOffset.UTC);
    }

    public HabitResponse createHabit(String userId, CreateHabitRequest request) {
        String name = request.name() == null ? "" : request.name().trim();
        String category = request.category() == null ? "General" : request.category().trim();
        String cadenceType = request.cadenceType() == null ? "DAILY" : request.cadenceType().trim().toUpperCase();
        Integer cadenceTarget = request.cadenceTarget() == null ? 1 : request.cadenceTarget();

        Habit habit = new Habit(userId, name, category, cadenceType, cadenceTarget);
        habit.setWeeklyTarget(request.weeklyTarget());
        habit.setMonthlyTarget(request.monthlyTarget());
        habit.setTrackingMode(normalizeTrackingMode(request.trackingMode()));
        habit.setFeaturedGoal(Boolean.TRUE.equals(request.featuredGoal()));
        habit.setScheduledTime(parseScheduledTime(request.scheduledTime()));
        habit.setReminderEnabled(
                Boolean.TRUE.equals(request.reminderEnabled()) && habit.getScheduledTime() != null
        );
        habit.setMotivation(blankToNull(request.motivation()));
        if (request.topOutThresholdDays() != null) {
            habit.setTopOutThresholdDays(requireValidCap(request.topOutThresholdDays()));
        }
        habit.setColor(normalizeColor(request.color()));
        habit.setUnit(blankToNull(request.unit()));

        requireUnderFreeTierCap(userId, habit);
        return toResponse(habitRepository.save(habit));
    }

    /**
     * Backstop for the free-tier habit-count caps (SKYLINE.md section 14
     * #21) — the mobile client pre-checks this and shows the paywall before
     * ever calling this endpoint, so hitting this exception in practice means
     * a stale client-side count or a direct API call bypassing the UI. The
     * message mirrors board 88's own copy so it reads the same wherever it
     * surfaces. Pro users (EntitlementService) are never capped.
     */
    private void requireUnderFreeTierCap(String userId, Habit candidate) {
        if (entitlementService.isEntitled(userId)) {
            return;
        }
        List<Habit> existing = habitRepository.findByUserIdAndArchivedFalseOrderByCreatedAtDesc(userId);
        boolean candidateHasDailyTarget = hasDailyTarget(candidate);
        boolean candidateIsMonthly = !candidateHasDailyTarget
                && candidate.getMonthlyTarget() != null && candidate.getMonthlyTarget() > 0;
        boolean candidateIsWeekly = !candidateHasDailyTarget && !candidateIsMonthly
                && candidate.getWeeklyTarget() != null && candidate.getWeeklyTarget() > 0;

        if (candidateIsMonthly) {
            long count = existing.stream().filter(h -> isMonthlyLot(h)).count();
            if (count >= EntitlementService.FREE_MONTHLY_HABIT_LIMIT) {
                throw new IllegalArgumentException(
                        "Your monthly lot is in use. The free plan holds " + EntitlementService.FREE_MONTHLY_HABIT_LIMIT
                                + " monthly habit. Unlock lifetime to keep growing your skyline.");
            }
        } else if (candidateIsWeekly) {
            long count = existing.stream().filter(h -> isWeeklyLot(h)).count();
            if (count >= EntitlementService.FREE_WEEKLY_HABIT_LIMIT) {
                throw new IllegalArgumentException(
                        "Your weekly lot is in use. The free plan holds " + EntitlementService.FREE_WEEKLY_HABIT_LIMIT
                                + " weekly habit. Unlock lifetime to keep growing your skyline.");
            }
        } else {
            long count = existing.stream().filter(this::hasDailyTarget).count();
            if (count >= EntitlementService.FREE_DAILY_HABIT_LIMIT) {
                throw new IllegalArgumentException(
                        "You have " + count + " daily towers standing, which is what the free plan holds."
                                + " Unlock lifetime to keep growing your skyline.");
            }
        }
    }

    /** Same monthly-over-weekly priority as mobile's cadenceProgress when both targets are set. */
    private boolean isMonthlyLot(Habit habit) {
        return !hasDailyTarget(habit) && habit.getMonthlyTarget() != null && habit.getMonthlyTarget() > 0;
    }

    private boolean isWeeklyLot(Habit habit) {
        return !hasDailyTarget(habit) && !isMonthlyLot(habit)
                && habit.getWeeklyTarget() != null && habit.getWeeklyTarget() > 0;
    }

    /** The cap is 1..35 days; anything else is a specific, user-facing 400. */
    private static int requireValidCap(int capDays) {
        if (!TowerCap.isValidCap(capDays)) {
            throw new IllegalArgumentException("Top out after must be between 1 and 35 days");
        }
        return capDays;
    }

    /** Blank clears to null (category fallback); anything else must be a palette key. */
    private static String normalizeColor(String value) {
        String trimmed = blankToNull(value);
        if (trimmed == null) {
            return null;
        }
        String key = trimmed.toLowerCase();
        if (!TowerColors.isValid(key)) {
            throw new IllegalArgumentException("Pick one of the tower colours");
        }
        return key;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public HabitResponse updateHabit(String userId, Long habitId, UpdateHabitRequest request) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new EntityNotFoundException("Habit not found: " + habitId));

        if (!userId.equals(habit.getUserId())) {
            throw new ForbiddenException("Habit does not belong to user: " + userId);
        }

        if (request.name() != null && !request.name().isBlank()) {
            habit.setName(request.name().trim());
        }
        if (request.category() != null && !request.category().isBlank()) {
            habit.setCategory(request.category().trim());
        }
        if (request.cadenceType() != null && !request.cadenceType().isBlank()) {
            habit.setCadenceType(request.cadenceType().trim().toUpperCase());
        }
        if (request.cadenceTarget() != null) {
            habit.setCadenceTarget(request.cadenceTarget());
        }
        // A blank scheduledTime clears it, so the time can be removed after being set.
        if (request.scheduledTime() != null) {
            habit.setScheduledTime(parseScheduledTime(request.scheduledTime()));
        }
        if (request.reminderEnabled() != null) {
            habit.setReminderEnabled(request.reminderEnabled());
        }
        if (habit.getScheduledTime() == null) {
            habit.setReminderEnabled(false);
        }
        // weeklyTarget / monthlyTarget / motivation: null means "clear it", so always apply when key is present.
        // Since records always include the field, we apply unconditionally (null clears the value).
        habit.setWeeklyTarget(request.weeklyTarget());
        habit.setMonthlyTarget(request.monthlyTarget());
        habit.setMotivation(blankToNull(request.motivation()));

        if (request.trackingMode() != null) {
            habit.setTrackingMode(normalizeTrackingMode(request.trackingMode()));
        }
        if (request.featuredGoal() != null) {
            habit.setFeaturedGoal(request.featuredGoal());
        }

        if (request.archived() != null) {
            habit.setArchived(request.archived());
        }
        if (request.topOutThresholdDays() != null) {
            habit.setTopOutThresholdDays(requireValidCap(request.topOutThresholdDays()));
        }
        // null leaves the colour unchanged; "" clears it back to the category colour.
        if (request.color() != null) {
            habit.setColor(normalizeColor(request.color()));
        }
        // Same null-vs-blank convention as colour: null leaves it unchanged, "" clears it.
        if (request.unit() != null) {
            habit.setUnit(blankToNull(request.unit()));
        }

        return toResponse(habitRepository.save(habit));
    }

    private String normalizeTrackingMode(String value) {
        if (value == null) return "BOOLEAN";
        String upper = value.trim().toUpperCase();
        return upper.equals("COUNT") ? "COUNT" : "BOOLEAN";
    }

    /** Accepts "HH:mm" or "HH:mm:ss"; blank clears the time. */
    private LocalTime parseScheduledTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalTime.parse(value.trim());
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Invalid scheduledTime, expected HH:mm: " + value);
        }
    }

    public HabitResponse setArchived(String userId, Long habitId, boolean archived) {
        Habit habit = requireOwnedHabit(userId, habitId);
        habit.setArchived(archived);
        return toResponse(habitRepository.save(habit));
    }

    /**
     * Hard delete. Archiving is the reversible option; this one is not, so the
     * habit's check-in history goes with it rather than being orphaned.
     */
    @Transactional
    public void deleteHabit(String userId, Long habitId) {
        Habit habit = requireOwnedHabit(userId, habitId);
        checkInRepository.deleteByHabitId(habit.getId());
        streakFreezeRepository.deleteByHabitId(habit.getId());
        shieldAwardRepository.deleteByHabitId(habit.getId());
        habitTowerRepository.deleteByHabitId(habit.getId());
        habitRepository.delete(habit);
    }

    private Habit requireOwnedHabit(String userId, Long habitId) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new EntityNotFoundException("Habit not found: " + habitId));

        if (!userId.equals(habit.getUserId())) {
            throw new ForbiddenException("Habit does not belong to user: " + userId);
        }

        return habit;
    }

    /** Shield Days currently banked, available to auto-protect a habit's streak — see ShieldAwardService. */
    public int getShieldsAvailable(String userId) {
        return shieldAwardService.getAvailable(userId);
    }

    /**
     * Manually protects this habit's streak for today — the proactive
     * version of what PersonalStreakFreezeScheduler otherwise does
     * automatically overnight (e.g. for a known vacation/sick day, rather
     * than waiting to find out tomorrow). Same eligibility rules as the
     * automatic path: a banked shield is required, and — new rule for the
     * manual path specifically — the streak must already be 7+ days, so
     * this can't be used to protect a streak that barely exists yet.
     */
    @Transactional
    public HabitResponse activateShield(String userId, Long habitId, String timezone) {
        Habit habit = requireOwnedHabit(userId, habitId);
        ZoneId zone = resolveZone(timezone);
        LocalDate today = Instant.now().atZone(zone).toLocalDate();

        if (streakFreezeRepository.findByHabitIdAndUsedOnDate(habitId, today).isPresent()) {
            throw new IllegalArgumentException("This habit is already shielded today");
        }

        List<CheckIn> checkIns = checkInRepository.findByUserIdAndHabitIdOrderByOccurredAtAsc(userId, habitId);
        var frozenDays = streakFreezeRepository.findByHabitId(habitId).stream()
                .map(StreakFreeze::getUsedOnDate)
                .collect(Collectors.toSet());
        StreakCalculator.Streaks streaks = StreakCalculator.compute(checkIns, zone, Instant.now(), frozenDays);
        if (streaks.current() < ShieldAwardService.MILESTONE_INTERVAL) {
            throw new IllegalArgumentException(
                    "Streak must be " + ShieldAwardService.MILESTONE_INTERVAL + "+ days to shield it manually");
        }
        if (shieldAwardService.getAvailable(userId) <= 0) {
            throw new IllegalArgumentException("No Shield Days available");
        }

        streakFreezeRepository.save(new StreakFreeze(userId, habitId, today, StreakFreeze.PERSONAL_GRACE));
        // Freezing today can itself change the current streak (a day that
        // was "at risk" now counts) — recompute with the freeze in place
        // rather than reusing the pre-save `streaks` above.
        recomputeAndPersistStreak(habit, zone);
        return toResponse(habit, zone);
    }

    /** Undoes activateShield — deletes today's freeze (manual or automatic), refunding the shield either way. */
    @Transactional
    public HabitResponse deactivateShield(String userId, Long habitId, String timezone) {
        Habit habit = requireOwnedHabit(userId, habitId);
        ZoneId zone = resolveZone(timezone);
        LocalDate today = Instant.now().atZone(zone).toLocalDate();

        streakFreezeRepository.findByHabitIdAndUsedOnDate(habitId, today)
                .filter(freeze -> StreakFreeze.PERSONAL_GRACE.equals(freeze.getSource()))
                .ifPresent(streakFreezeRepository::delete);

        recomputeAndPersistStreak(habit, zone);
        return toResponse(habit, zone);
    }

    private static final int STREAK_REPAIR_WINDOW_DAYS = 2;

    /**
     * Recovers a recently-broken personal streak — distinct from Shield Days
     * (activateShield/PersonalStreakFreezeScheduler), which only ever protect a
     * streak *before* it breaks and require a banked shield. This is the other
     * direction: the streak already broke, nothing was banked to catch it, and
     * the user wants it back. Framed as "pick back up," not a thing to earn.
     *
     * Finds the single most recent day in the last STREAK_REPAIR_WINDOW_DAYS
     * (today exclusive — a day isn't "broken" until it's fully closed) that has
     * no check-in, no existing freeze, and an active streak immediately before
     * it — then freezes exactly that day, the same mechanism Shield Days use
     * (StreakCalculator treats a freeze as a non-breaking gap either way).
     * Capped at once per habit per calendar month.
     */
    @Transactional
    public HabitResponse repairStreak(String userId, Long habitId, String timezone) {
        Habit habit = requireOwnedHabit(userId, habitId);
        ZoneId zone = resolveZone(timezone);
        LocalDate today = Instant.now().atZone(zone).toLocalDate();
        LocalDate habitCreatedDate = habit.getCreatedAt().atZone(zone).toLocalDate();

        List<StreakFreeze> existingFreezes = streakFreezeRepository.findByHabitId(habitId);
        boolean alreadyRepairedThisMonth = existingFreezes.stream().anyMatch(f ->
                StreakFreeze.PERSONAL_REPAIR.equals(f.getSource())
                        && f.getUsedOnDate().getYear() == today.getYear()
                        && f.getUsedOnDate().getMonth() == today.getMonth());
        if (alreadyRepairedThisMonth) {
            throw new IllegalArgumentException("Streak repair already used for this habit this month");
        }

        Set<LocalDate> frozenDays = existingFreezes.stream()
                .map(StreakFreeze::getUsedOnDate)
                .collect(Collectors.toSet());
        List<CheckIn> checkIns = checkInRepository.findByUserIdAndHabitIdOrderByOccurredAtAsc(userId, habitId);
        Set<LocalDate> checkedInDays = checkIns.stream()
                .map(c -> c.getOccurredAt().atZone(zone).toLocalDate())
                .collect(Collectors.toSet());

        for (int daysAgo = 1; daysAgo <= STREAK_REPAIR_WINDOW_DAYS; daysAgo++) {
            LocalDate candidate = today.minusDays(daysAgo);
            if (candidate.isBefore(habitCreatedDate)) {
                break; // can't repair a day before the habit existed
            }
            if (checkedInDays.contains(candidate) || frozenDays.contains(candidate)) {
                continue; // that day wasn't broken
            }
            Instant asOfCandidate = candidate.atStartOfDay(zone).toInstant();
            StreakCalculator.Streaks asOfThen = StreakCalculator.compute(checkIns, zone, asOfCandidate, frozenDays);
            if (asOfThen.current() > 0) {
                streakFreezeRepository.save(new StreakFreeze(userId, habitId, candidate, StreakFreeze.PERSONAL_REPAIR));
                recomputeAndPersistStreak(habit, zone);
                return toResponse(habit, zone);
            }
        }

        throw new IllegalArgumentException("No recently broken streak to repair for this habit");
    }

    public List<CheckIn> listCheckIns(String userId, Long habitId) {
        return checkInRepository.findByUserIdAndHabitIdOrderByOccurredAtDesc(userId, habitId);
    }

    // Self-invocation note: this delegates to the @Transactional overload
    // below, but Spring's @Transactional only applies through the proxy, not
    // on an internal this.method() call — so this overload needs its own
    // @Transactional too, or a caller entering through here wouldn't get a
    // transaction at all.
    @Transactional
    public CheckIn createCheckIn(String userId, Long habitId, CheckInRequest request) {
        return createCheckIn(userId, habitId, request, null);
    }

    @Transactional
    public CheckIn createCheckIn(String userId, Long habitId, CheckInRequest request, String timezone) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new EntityNotFoundException("Habit not found: " + habitId));

        if (!userId.equals(habit.getUserId())) {
            throw new ForbiddenException("Habit does not belong to user: " + userId);
        }

        Instant occurredAt = request.occurredAt() != null ? request.occurredAt() : Instant.now();

        // Backdating is allowed (as far back as the habit itself existing),
        // but a client-supplied occurredAt is still just client input — don't
        // trust it blindly. Bucketed in the client's own zone (falls back to
        // UTC if absent/invalid) so a day boundary here agrees with whatever
        // local day the mobile calendar showed the user when they tapped it —
        // a fixed "noon local" timestamp alone can't guarantee that for every
        // real-world UTC offset (e.g. UTC+13/+14 can still roll to the
        // adjacent UTC day), so the server needs to bucket in the same zone
        // the client is reasoning in, same as StreakCalculator.
        ZoneId zone = resolveZone(timezone);

        if (occurredAt.isAfter(Instant.now())) {
            throw new IllegalArgumentException("Cannot check in for a future date: " + occurredAt);
        }
        LocalDate occurredDay = occurredAt.atZone(zone).toLocalDate();
        LocalDate habitCreatedDay = habit.getCreatedAt().atZone(zone).toLocalDate();
        if (occurredDay.isBefore(habitCreatedDay)) {
            throw new IllegalArgumentException(
                    "Cannot check in before the habit was created (" + habitCreatedDay + "): " + occurredDay);
        }

        // BOOLEAN habits are a single toggle per day (see Habit.java) — COUNT
        // habits are allowed multiple check-ins a day by design, so only guard
        // the BOOLEAN case against duplicate taps/retries landing twice.
        if ("BOOLEAN".equals(habit.getTrackingMode())) {
            Instant dayStart = occurredDay.atStartOfDay(zone).toInstant();
            Instant dayEnd = occurredDay.plusDays(1).atStartOfDay(zone).toInstant();
            boolean alreadyCheckedIn = checkInRepository.existsByHabitIdAndOccurredAtBetween(habitId, dayStart, dayEnd);
            if (alreadyCheckedIn) {
                throw new DuplicateCheckInException("Habit " + habitId + " is already checked in for " + occurredDay);
            }
        }

        CheckIn checkIn = new CheckIn(
                habitId,
                userId,
                occurredAt,
                request.value() != null ? request.value() : 1,
                request.source() != null ? request.source() : "manual"
        );

        // If this habit is linked to a group (see groups.GroupMember), tag the
        // check-in so its group's shared streak gets recomputed below.
        groupMemberRepository.findByHabitIdAndStatus(habitId, GroupMember.ACTIVE).ifPresent(member -> {
            checkIn.setGroupId(member.getGroupId());
            notifyGroupmatesOfCheckIn(member.getGroupId(), userId, habit.getName());
        });

        CheckIn saved = checkInRepository.save(checkIn);
        if (saved.getGroupId() != null) {
            recomputeGroupStreakQuietly(saved.getGroupId());
        }
        recomputeAndPersistStreak(habit, zone);
        return saved;
    }

    /** Best-effort, same convention as notifyGroupmatesOfCheckIn right above — a stale shared
     * streak for a moment is harmless, but it must never fail the check-in that triggered it. */
    private void recomputeGroupStreakQuietly(Long groupId) {
        try {
            groupStreakUpdater.recomputeGroupStreak(groupId);
        } catch (Exception e) {
            log.warn("Could not recompute group streak for group {}: {}", groupId, e.getMessage());
        }
    }

    /** Best-effort fan-out to every *other* active member of this shared habit's group —
     * notifyAll itself never throws, matching the convention that a notification-write
     * failure must never roll back the check-in that triggered it. */
    private void notifyGroupmatesOfCheckIn(Long groupId, String checkedInUserId, String habitName) {
        String actorName = userLookupService.resolve(checkedInUserId).displayName();
        List<String> otherMemberIds = groupMemberRepository.findByGroupIdAndStatus(groupId, GroupMember.ACTIVE).stream()
                .map(GroupMember::getUserId)
                .filter(id -> !id.equals(checkedInUserId))
                .toList();
        appNotificationService.notifyAll(otherMemberIds, AppNotification.GROUP_CHECKIN, "Checked in today",
                actorName + " checked in for \"" + habitName + "\" today", groupId, null, null);
    }

    @Transactional
    public void deleteCheckIn(String userId, Long checkInId, String timezone) {
        CheckIn checkIn = checkInRepository.findById(checkInId)
                .orElseThrow(() -> new EntityNotFoundException("Check-in not found: " + checkInId));

        if (!userId.equals(checkIn.getUserId())) {
            throw new ForbiddenException("Check-in does not belong to user: " + userId);
        }

        checkInRepository.delete(checkIn);
        if (checkIn.getGroupId() != null) {
            recomputeGroupStreakQuietly(checkIn.getGroupId());
        }
        habitRepository.findById(checkIn.getHabitId())
                .ifPresent(habit -> recomputeAndPersistStreak(habit, resolveZone(timezone)));
    }

    /**
     * Closes the habit's current tower segment and starts a new one
     * (SKYLINE.md section 6). Daily-cadence only — a weekly/monthly habit
     * has no tower to top out. Age is measured from the *current segment's*
     * own start, not the habit's overall createdAt, so a freshly topped-out
     * tower has to earn its own age again before it can be topped out a
     * second time.
     */
    @Transactional
    public HabitResponse topOutHabit(String userId, Long habitId, String timezone) {
        Habit habit = requireOwnedHabit(userId, habitId);
        if (!hasDailyTarget(habit)) {
            throw new IllegalArgumentException("Only daily habits can be topped out");
        }

        ZoneId zone = resolveZone(timezone);
        // Manual top-out is allowed on any day, until the tower tops out on
        // its own at its cap — there is no minimum age.
        habitTowerService.topOut(habit, zone);
        return toResponse(habit, zone);
    }

    /**
     * Automatic top-out (SKYLINE.md section 6): if the habit's open tower has
     * stood its cap in local calendar days, closes it once at the most recent
     * cap boundary and starts a new tower there. Returns whether it topped
     * out. Idempotent (a second call finds a fresh tower and does nothing);
     * called by TowerAutoTopOutScheduler, not by a request. Daily-cadence
     * habits only; retired habits are left alone.
     */
    @Transactional
    public boolean autoTopOutIfDue(Habit habit, ZoneId zone, Instant now) {
        if (habit.isArchived() || !hasDailyTarget(habit)) {
            return false;
        }
        HabitTower open = habitTowerService.currentSegment(habit);
        var boundary = TowerCap.latestDueBoundary(open.getStartedAt(), habit.getTopOutThresholdDays(), zone, now);
        if (boundary.isEmpty()) {
            return false;
        }
        habitTowerService.topOutAt(habit, zone, boundary.get(), true);
        return true;
    }

    /** One-time, idempotent clamp of caps above the new maximum (35). Returns rows changed. */
    @Transactional
    public int clampTopOutCaps() {
        return habitRepository.clampTopOutThresholds(TowerCap.MAX_CAP_DAYS);
    }

    /**
     * Mirrors mobile's utils/cadence.js hasDailyTarget — a habit is a tower
     * (not a weekly/monthly "lot") unless it's explicitly a legacy
     * WEEKLY/MONTHLY cadenceType, or it carries a period target with a
     * default (<=1) cadenceTarget. The real creation form always sends
     * cadenceType=DAILY (mobile/screens/HabitsScreen.js's deriveCadenceType),
     * even for a period-only habit, so cadenceType alone can't tell a tower
     * habit apart from a lot habit — this has to look at the targets too.
     * One intentional gap: mobile's own check also reads a client-only
     * `dailyTargetExplicit` flag that is never sent to or stored by this
     * backend, so a habit that explicitly sets both a daily target *and* a
     * period target with cadenceTarget<=1 reads here as period-only even
     * though the mobile client would call it a tower. Narrow and
     * pre-existing (not introduced by this check) — SKYLINE.md section 4a's
     * "add explicit daily-target storage" item, not solved by this phase.
     */
    private boolean hasDailyTarget(Habit habit) {
        String cadenceKey = habit.getCadenceType() == null ? "DAILY" : habit.getCadenceType().toUpperCase();
        if ("WEEKLY".equals(cadenceKey) || "MONTHLY".equals(cadenceKey)) {
            return false;
        }
        boolean hasPeriodTarget = (habit.getWeeklyTarget() != null && habit.getWeeklyTarget() > 0)
                || (habit.getMonthlyTarget() != null && habit.getMonthlyTarget() > 0);
        if (hasPeriodTarget) {
            return habit.getCadenceTarget() != null && habit.getCadenceTarget() > 1;
        }
        return true;
    }

    /** Every date this habit was shielded (either personal grace or a repaired day) —
     * both read as "protected" with no visual distinction between the two (CLAUDE.md). */
    public List<LocalDate> getShieldedDates(String userId, Long habitId) {
        requireOwnedHabit(userId, habitId);
        return streakFreezeRepository.findByHabitId(habitId).stream()
                .map(StreakFreeze::getUsedOnDate)
                .distinct()
                .sorted()
                .toList();
    }
}

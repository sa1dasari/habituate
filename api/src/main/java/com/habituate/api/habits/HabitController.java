package com.habituate.api.habits;

import com.habituate.api.checkins.CheckInRequest;
import com.habituate.api.checkins.CheckInResponse;
import com.habituate.api.config.FirebaseAuthFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HabitController {

    private final HabitService habitService;

    public HabitController(HabitService habitService) {
        this.habitService = habitService;
    }

    /** Extracts the verified Firebase UID set by FirebaseAuthFilter. */
    private String userId(HttpServletRequest req) {
        return (String) req.getAttribute(FirebaseAuthFilter.USER_ID_ATTRIBUTE);
    }

    @GetMapping("/habits")
    public List<HabitResponse> listHabits(
            HttpServletRequest req,
            @RequestParam(defaultValue = "false") boolean archived,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {

        String userId = userId(req);
        return archived
                ? habitService.listArchivedHabits(userId, timezone)
                : habitService.listHabits(userId, timezone);
    }

    @PostMapping("/habits")
    @ResponseStatus(HttpStatus.CREATED)
    public HabitResponse createHabit(HttpServletRequest req, @Valid @RequestBody CreateHabitRequest request) {
        return habitService.createHabit(userId(req), request);
    }

    @PutMapping("/habits/{habitId}")
    public HabitResponse updateHabit(
            HttpServletRequest req,
            @PathVariable Long habitId,
            @Valid @RequestBody UpdateHabitRequest request) {
        return habitService.updateHabit(userId(req), habitId, request);
    }

    /** Permanent — removes the habit and its check-ins. Archiving is PUT with {"archived": true}. */
    @DeleteMapping("/habits/{habitId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHabit(HttpServletRequest req, @PathVariable Long habitId) {
        habitService.deleteHabit(userId(req), habitId);
    }

    /** Shield Days currently banked — see ShieldAwardService. */
    @GetMapping("/habits/shields")
    public Map<String, Integer> getShields(HttpServletRequest req) {
        return Map.of("available", habitService.getShieldsAvailable(userId(req)));
    }

    /** Every finished tower across the caller's own non-archived habits (design-review board 58). */
    @GetMapping("/habits/finished-towers")
    public List<FinishedTowerResponse> listFinishedTowers(HttpServletRequest req) {
        return habitService.listFinishedTowers(userId(req));
    }

    /** Manually protects this habit's streak for today — requires a 7+ day streak and a banked shield. */
    @PostMapping("/habits/{habitId}/shield")
    public HabitResponse activateShield(
            HttpServletRequest req,
            @PathVariable Long habitId,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {
        return habitService.activateShield(userId(req), habitId, timezone);
    }

    @DeleteMapping("/habits/{habitId}/shield")
    public HabitResponse deactivateShield(
            HttpServletRequest req,
            @PathVariable Long habitId,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {
        return habitService.deactivateShield(userId(req), habitId, timezone);
    }

    /** Recovers a recently-broken (last 48h) personal streak — once per habit per calendar month. */
    @PostMapping("/habits/{habitId}/repair-streak")
    public HabitResponse repairStreak(
            HttpServletRequest req,
            @PathVariable Long habitId,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {
        return habitService.repairStreak(userId(req), habitId, timezone);
    }

    @GetMapping("/habits/{habitId}/check-ins")
    public List<CheckInResponse> listCheckIns(HttpServletRequest req, @PathVariable Long habitId) {
        return habitService.listCheckIns(userId(req), habitId).stream()
                .map(CheckInResponse::from)
                .toList();
    }

    @PostMapping("/habits/{habitId}/check-ins")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckInResponse createCheckIn(
            HttpServletRequest req,
            @PathVariable Long habitId,
            @Valid @RequestBody(required = false) CheckInRequest request,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {

        CheckInRequest safeRequest = request == null ? new CheckInRequest(null, 1, "manual") : request;
        return CheckInResponse.from(habitService.createCheckIn(userId(req), habitId, safeRequest, timezone));
    }

    @DeleteMapping("/check-ins/{checkInId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCheckIn(
            HttpServletRequest req,
            @PathVariable Long checkInId,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {
        habitService.deleteCheckIn(userId(req), checkInId, timezone);
    }

    /** Closes the current tower segment and starts a new one (SKYLINE.md section 6, daily-cadence only). */
    @PostMapping("/habits/{habitId}/top-out")
    public HabitResponse topOutHabit(
            HttpServletRequest req,
            @PathVariable Long habitId,
            @RequestHeader(value = "X-Timezone", required = false) String timezone) {
        return habitService.topOutHabit(userId(req), habitId, timezone);
    }

    /** Every date (yyyy-MM-dd) this habit was shielded — backs the inside view's glass/shield floors. */
    @GetMapping("/habits/{habitId}/shielded-dates")
    public List<String> getShieldedDates(HttpServletRequest req, @PathVariable Long habitId) {
        return habitService.getShieldedDates(userId(req), habitId).stream()
                .map(Object::toString)
                .toList();
    }
}

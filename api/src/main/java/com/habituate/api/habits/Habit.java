package com.habituate.api.habits;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalTime;

@Entity
@Table(name = "habits")
public class Habit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String userId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false)
    private String cadenceType;

    @Column(nullable = false)
    private Integer cadenceTarget = 1;

    /**
     * Optional targets at weekly and monthly scale, independent of cadenceTarget.
     * A gym habit can have cadenceTarget=1 (daily), weeklyTarget=3, monthlyTarget=10
     * all at once. Null means "no target set at that scale".
     */
    @Column
    private Integer weeklyTarget;

    @Column
    private Integer monthlyTarget;

    /**
     * BOOLEAN: one check-in per day, toggled on/off (default — "did it happen today").
     * COUNT: any number of check-ins per day, each carrying a value; period progress
     * sums the values instead of counting days. Needed for targets like "50 job
     * applications this month" that can't be satisfied one-per-day.
     */
    @Column(nullable = false, columnDefinition = "varchar(255) not null default 'BOOLEAN'")
    private String trackingMode = "BOOLEAN";

    /**
     * Pins this habit's existing weekly/monthly target into the Habits page's
     * Goals section. Deliberately not automatic for every habit with a period
     * target — that would clutter Goals with every habit that happens to have
     * one. No separate target/progress is stored here; it's the same
     * weeklyTarget/monthlyTarget and check-ins the habit already has.
     */
    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean featuredGoal = false;

    /** Optional time of day the user intends to do the habit. Never enforced. */
    @Column(name = "scheduled_time")
    private LocalTime scheduledTime;

    /** Only meaningful with a scheduled time; delivery lands with FCM in Phase 9. */
    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean reminderEnabled = false;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean archived = false;

    /**
     * How many days a tower (daily-cadence only — see SKYLINE.md section 6)
     * must stand before "Top out" becomes available. Per-habit so a user can
     * tune it at creation or edit; defaults to 30 (revised 2026-11-10 — was a
     * fixed ~60 days for every habit). Measured from the current open
     * segment's own start, not the habit's overall createdAt — topping out
     * starts a fresh segment that has to earn its own age before it can be
     * topped out again. Weekly/monthly habits never read this field at all.
     */
    @Column(nullable = false, columnDefinition = "integer not null default 30")
    private int topOutThresholdDays = 30;

    /** Optional, user-written "why this matters" statement — never required, never
     * auto-generated. Surfaced to Ask Habituate as grounding context (CoachContextBuilder)
     * so the coach can reference the user's own stated motivation instead of guessing one. */
    @Column(columnDefinition = "text")
    private String motivation;

    /** Optional tower colour palette key (TowerColors); null = category colour. */
    @Column(length = 20)
    private String color;

    /** Optional unit for a COUNT-mode habit's amount (e.g. "glasses", "pages", "words").
     * Display-only — never used in any calculation; a BOOLEAN habit ignores this entirely. */
    @Column(length = 30)
    private String unit;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    /**
     * Kept up to date by HabitService.recomputeAndPersistStreak at every
     * write that can change which days count (a check-in, a freeze
     * applied/removed, a repair) — not recomputed from the full check-in
     * history on every read. listHabits()/listArchivedHabits() run after
     * every single mutation (the mobile client's refresh), so a live
     * recompute on every GET meant every check-in cost an unbounded,
     * ever-growing-with-history re-scan across every one of the user's
     * habits, not just the one that changed.
     */
    @Column(nullable = false, columnDefinition = "integer not null default 0")
    private int currentStreak = 0;

    @Column(nullable = false, columnDefinition = "integer not null default 0")
    private int longestStreak = 0;

    public Habit() {
    }

    public Habit(String userId, String name, String category, String cadenceType, Integer cadenceTarget) {
        this.userId = userId;
        this.name = name;
        this.category = category;
        this.cadenceType = cadenceType;
        this.cadenceTarget = cadenceTarget;
    }

    @PrePersist
    public void prePersist() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getCadenceType() {
        return cadenceType;
    }

    public void setCadenceType(String cadenceType) {
        this.cadenceType = cadenceType;
    }

    public Integer getCadenceTarget() {
        return cadenceTarget;
    }

    public void setCadenceTarget(Integer cadenceTarget) {
        this.cadenceTarget = cadenceTarget;
    }

    public Integer getWeeklyTarget() {
        return weeklyTarget;
    }

    public void setWeeklyTarget(Integer weeklyTarget) {
        this.weeklyTarget = weeklyTarget;
    }

    public Integer getMonthlyTarget() {
        return monthlyTarget;
    }

    public void setMonthlyTarget(Integer monthlyTarget) {
        this.monthlyTarget = monthlyTarget;
    }

    public String getTrackingMode() {
        return trackingMode;
    }

    public void setTrackingMode(String trackingMode) {
        this.trackingMode = trackingMode;
    }

    public boolean isFeaturedGoal() {
        return featuredGoal;
    }

    public void setFeaturedGoal(boolean featuredGoal) {
        this.featuredGoal = featuredGoal;
    }

    public LocalTime getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(LocalTime scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

    public boolean isReminderEnabled() {
        return reminderEnabled;
    }

    public void setReminderEnabled(boolean reminderEnabled) {
        this.reminderEnabled = reminderEnabled;
    }

    public boolean isArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    public int getTopOutThresholdDays() {
        return topOutThresholdDays;
    }

    public void setTopOutThresholdDays(int topOutThresholdDays) {
        this.topOutThresholdDays = topOutThresholdDays;
    }

    public String getMotivation() {
        return motivation;
    }

    public void setMotivation(String motivation) {
        this.motivation = motivation;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public int getCurrentStreak() {
        return currentStreak;
    }

    public void setCurrentStreak(int currentStreak) {
        this.currentStreak = currentStreak;
    }

    public int getLongestStreak() {
        return longestStreak;
    }

    public void setLongestStreak(int longestStreak) {
        this.longestStreak = longestStreak;
    }
}

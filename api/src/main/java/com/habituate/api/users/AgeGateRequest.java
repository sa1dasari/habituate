package com.habituate.api.users;

/** dateOfBirth is "YYYY-MM-DD" — the one-time age-gate submission (board 116, 2026-12-08). */
public record AgeGateRequest(String dateOfBirth) {
}

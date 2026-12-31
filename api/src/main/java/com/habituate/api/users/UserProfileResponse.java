package com.habituate.api.users;

/** username is null until the user has chosen one — the mobile app treats that as "must
 * complete setup" and blocks entry past a username-picker screen. profileVisibility is
 * "PUBLIC" or "PRIVATE" — see User.getProfileVisibility(), never null even for a row
 * predating the column. ageConfirmed mirrors ageGateCompletedAt != null — the mobile app
 * blocks entry behind a one-time age-gate screen while this is false (board 116). No raw
 * date of birth, phone number, address or gender here (board 116 data-minimisation pass,
 * 2026-12-08) — Personal Info only ever shows a read-only "Confirmed" state, never the
 * date itself, and the other three fields are no longer part of the product at all. */
public record UserProfileResponse(
        String timezone,
        String pronouns,
        String bio,
        boolean ageConfirmed,
        String username,
        String profileVisibility) {
}

package com.habituate.api.users;

/** Board 116 (2026-12-08): pronouns/bio only — dateOfBirth/phoneNumber/address/gender are no
 * longer client-editable (dateOfBirth is set once via the age-gate endpoint instead; the other
 * three are dropped from the product entirely). Null or blank clears the field; the client
 * always sends both current values on save (same sparse-body-wipe-avoidance convention as the
 * rest of this codebase), even though only one is usually actually changing. */
public record UpdateUserProfileRequest(String pronouns, String bio) {
}

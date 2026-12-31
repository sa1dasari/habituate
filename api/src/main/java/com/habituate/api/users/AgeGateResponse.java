package com.habituate.api.users;

/** eligible=false is a legitimate result, not an error — the owner's call is to block outright
 * (board 116), so the client shows a permanent blocked screen rather than retrying. */
public record AgeGateResponse(boolean eligible) {
}

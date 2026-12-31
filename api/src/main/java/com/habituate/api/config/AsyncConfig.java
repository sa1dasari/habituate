package com.habituate.api.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Enables @Async for best-effort side effects that must never block the
 * request that triggered them (e.g. FeedbackNotificationService's email —
 * documented as best-effort already, but wasn't actually off the request
 * thread until this). Not a message broker or event pipeline — just
 * Spring's own thread-pool-backed async method dispatch, so it doesn't
 * touch the synchronous-in-request rule for check-ins/group streaks.
 */
@Configuration
@EnableAsync
public class AsyncConfig {
}

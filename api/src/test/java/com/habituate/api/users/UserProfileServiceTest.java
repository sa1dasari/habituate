package com.habituate.api.users;

import com.habituate.api.groups.Friendship;
import com.habituate.api.groups.FriendshipRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class UserProfileServiceTest {

    @Autowired
    private UserProfileService userProfileService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FriendshipRepository friendshipRepository;

    private String userId;
    private final List<String> extraUserIdsToClean = new ArrayList<>();

    @AfterEach
    void cleanup() {
        if (userId != null) {
            deleteFriendships(userId);
            userRepository.deleteById(userId);
        }
        extraUserIdsToClean.forEach(id -> {
            deleteFriendships(id);
            userRepository.deleteById(id);
        });
        extraUserIdsToClean.clear();
    }

    // The derived deleteByX query needs an active transaction to remove() each matched row —
    // fine from UserProfileService's own @Transactional method, but not called bare from a test's
    // @AfterEach. find-then-deleteById instead, since deleteById is always transactional-safe
    // (JpaRepository wraps it itself).
    private void deleteFriendships(String userId) {
        friendshipRepository.findByRequesterIdOrRecipientId(userId, userId)
                .forEach(f -> friendshipRepository.deleteById(f.getId()));
    }

    @Test
    void getProfile_defaultsToNulls_whenUserHasNoRow() {
        UserProfileResponse profile = userProfileService.getProfile("profile-test-user-none");
        assertThat(profile.timezone()).isNull();
        assertThat(profile.pronouns()).isNull();
        assertThat(profile.bio()).isNull();
        assertThat(profile.ageConfirmed()).isFalse();
        assertThat(profile.username()).isNull();
    }

    @Test
    void updateProfile_savesPronounsAndBio() {
        userId = "profile-test-user-7";
        UserProfileResponse updated = userProfileService.updateProfile(userId, new UpdateUserProfileRequest("they/them", "Hello"));
        assertThat(updated.pronouns()).isEqualTo("they/them");
        assertThat(updated.bio()).isEqualTo("Hello");
        assertThat(userProfileService.getProfile(userId).bio()).isEqualTo("Hello");
    }

    @Test
    void updateProfile_blankPronounsAndBioClearThem() {
        userId = "profile-test-user-8";
        userProfileService.updateProfile(userId, new UpdateUserProfileRequest("she/her", "Bio"));
        UserProfileResponse cleared = userProfileService.updateProfile(userId, new UpdateUserProfileRequest("  ", null));
        assertThat(cleared.pronouns()).isNull();
        assertThat(cleared.bio()).isNull();
    }

    @Test
    void updateProfile_preservesExistingTimezone() {
        userId = "profile-test-user-2";
        userRepository.save(new User(userId, "America/New_York"));
        UserProfileResponse updated = userProfileService.updateProfile(userId, new UpdateUserProfileRequest("he/him", null));
        assertThat(updated.timezone()).isEqualTo("America/New_York");
    }


    @Test
    void setUsername_normalizesToLowercaseAndPersists() {
        userId = "profile-test-user-9";
        UserProfileResponse updated = userProfileService.setUsername(userId, "  CoolUser_42 ".trim());
        assertThat(updated.username()).isEqualTo("cooluser_42");

        UserProfileResponse fetched = userProfileService.getProfile(userId);
        assertThat(fetched.username()).isEqualTo("cooluser_42");
    }

    @Test
    void setUsername_rejectsInvalidFormat() {
        userId = "profile-test-user-10";
        assertThatThrownBy(() -> userProfileService.setUsername(userId, "no"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> userProfileService.setUsername(userId, "has spaces"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void setUsername_rejectsAlreadyTakenCaseInsensitive() {
        userId = "profile-test-user-11a";
        userProfileService.setUsername(userId, "takenname");

        String other = "profile-test-user-11b";
        assertThatThrownBy(() -> userProfileService.setUsername(other, "TakenName"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void isUsernameAvailable_falseWhenTaken() {
        userId = "profile-test-user-12";
        userProfileService.setUsername(userId, "takentwo");
        assertThat(userProfileService.isUsernameAvailable("takentwo")).isFalse();
        assertThat(userProfileService.isUsernameAvailable("definitely_free")).isTrue();
    }

    @Test
    void searchByUsername_findsPartialMatchExcludingSelf() {
        userId = "profile-test-user-13a";
        userProfileService.setUsername(userId, "searchable_person");

        String other = "profile-test-user-13b";
        var results = userProfileService.searchByUsername(other, "searchable");
        assertThat(results).anyMatch(r -> r.userId().equals(userId));

        var selfSearch = userProfileService.searchByUsername(userId, "searchable");
        assertThat(selfSearch).noneMatch(r -> r.userId().equals(userId));
    }

    /** Regression coverage for the "Add" button never becoming "Sent" bug — the search
     * endpoint must surface the viewer's existing relationship with a result, since
     * sendRequestByUsername rejects a duplicate send with no other way for the client
     * to have known about it (closing/reopening AddFriendModal has no local memory of
     * a request sent in a prior session). */
    @Test
    void searchByUsername_reportsRequestSentStatus() {
        userId = "profile-test-user-14a";
        String other = "profile-test-user-14b";
        extraUserIdsToClean.add(other);
        userProfileService.setUsername(userId, "rel_viewer_sent");
        userProfileService.setUsername(other, "rel_target_sent");

        friendshipRepository.save(new Friendship(userId, other));

        var results = userProfileService.searchByUsername(userId, "rel_target_sent");
        assertThat(results).singleElement()
                .satisfies(r -> assertThat(r.relationshipStatus()).isEqualTo("REQUEST_SENT"));
    }

    @Test
    void searchByUsername_reportsRequestReceivedStatus() {
        userId = "profile-test-user-15a";
        String other = "profile-test-user-15b";
        extraUserIdsToClean.add(other);
        userProfileService.setUsername(userId, "rel_viewer_recv");
        userProfileService.setUsername(other, "rel_target_recv");

        friendshipRepository.save(new Friendship(other, userId));

        var results = userProfileService.searchByUsername(userId, "rel_target_recv");
        assertThat(results).singleElement()
                .satisfies(r -> assertThat(r.relationshipStatus()).isEqualTo("REQUEST_RECEIVED"));
    }

    @Test
    void searchByUsername_reportsFriendsStatus() {
        userId = "profile-test-user-16a";
        String other = "profile-test-user-16b";
        extraUserIdsToClean.add(other);
        userProfileService.setUsername(userId, "rel_viewer_frnd");
        userProfileService.setUsername(other, "rel_target_frnd");

        Friendship friendship = new Friendship(userId, other);
        friendship.setStatus(Friendship.ACCEPTED);
        friendshipRepository.save(friendship);

        var results = userProfileService.searchByUsername(userId, "rel_target_frnd");
        assertThat(results).singleElement()
                .satisfies(r -> assertThat(r.relationshipStatus()).isEqualTo("FRIENDS"));
    }

    @Test
    void searchByUsername_nullRelationshipStatusWhenNoneExists() {
        userId = "profile-test-user-17a";
        String other = "profile-test-user-17b";
        extraUserIdsToClean.add(other);
        userProfileService.setUsername(userId, "rel_viewer_none");
        userProfileService.setUsername(other, "rel_target_none");

        var results = userProfileService.searchByUsername(userId, "rel_target_none");
        assertThat(results).singleElement()
                .satisfies(r -> assertThat(r.relationshipStatus()).isNull());
    }

    @Test
    void resolveEmailForUsername_emptyForUnknownUsername() {
        assertThat(userProfileService.resolveEmailForUsername("definitely_not_a_real_username")).isEmpty();
    }

    @Test
    void resolveEmailForUsername_emptyForBlank() {
        assertThat(userProfileService.resolveEmailForUsername("")).isEmpty();
        assertThat(userProfileService.resolveEmailForUsername(null)).isEmpty();
    }
}

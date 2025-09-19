use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Session metadata structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessionMetadata {
    pub title: Option<String>,
    pub description: Option<String>,
    pub tags: Option<Vec<String>>,
    #[serde(rename = "gitBranch")]
    pub git_branch: Option<String>,
    #[serde(rename = "gitCommit")]
    pub git_commit: Option<String>,
}

/// Hook session request structure for POST /api/sessions
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookSessionRequest {
    #[serde(rename = "projectId")]
    pub project_id: Uuid,
    pub metadata: Option<SessionMetadata>,
}

/// Hook session response structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookSessionResponse {
    pub id: Uuid,
    #[serde(rename = "projectId")]
    pub project_id: Uuid,
    #[serde(rename = "startTime")]
    pub start_time: i64,
    #[serde(rename = "endTime")]
    pub end_time: Option<i64>,
    pub status: SessionStatus,
    #[serde(rename = "eventCount")]
    pub event_count: i32,
    #[serde(rename = "errorCount")]
    pub error_count: i32,
    pub metadata: Option<SessionMetadata>,
}

/// Session update request for PUT /api/sessions/{sessionId}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookSessionUpdateRequest {
    pub status: Option<SessionStatus>,
    #[serde(rename = "endTime")]
    pub end_time: Option<i64>,
    pub metadata: Option<SessionMetadata>,
}

/// Session status enumeration
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum SessionStatus {
    Active,
    Completed,
    Abandoned,
}

/// Hook sessions collection response for GET /api/sessions
#[derive(Debug, Serialize, Deserialize)]
pub struct HookSessionsResponse {
    pub sessions: Vec<HookSessionResponse>,
    #[serde(rename = "totalCount")]
    pub total_count: i32,
}

/// Query parameters for GET /api/sessions
#[derive(Debug, Deserialize)]
pub struct HookSessionQuery {
    #[serde(rename = "projectId")]
    pub project_id: Option<Uuid>,
    pub status: Option<SessionStatus>,
    pub limit: Option<i32>,
    pub offset: Option<i32>,
}

impl HookSessionRequest {
    /// Validate the session creation request
    pub fn validate(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Validate metadata if provided
        if let Some(ref metadata) = self.metadata {
            if let Some(ref title) = metadata.title {
                if title.is_empty() {
                    errors.push("Session title cannot be empty".to_string());
                } else if title.len() > 200 {
                    errors.push("Session title cannot exceed 200 characters".to_string());
                }
            }

            if let Some(ref description) = metadata.description {
                if description.len() > 1000 {
                    errors.push("Session description cannot exceed 1000 characters".to_string());
                }
            }

            if let Some(ref tags) = metadata.tags {
                if tags.len() > 20 {
                    errors.push("Session cannot have more than 20 tags".to_string());
                }

                for tag in tags {
                    if tag.is_empty() {
                        errors.push("Session tags cannot be empty".to_string());
                    } else if tag.len() > 50 {
                        errors.push(format!("Tag '{}' exceeds 50 characters", tag));
                    }
                }
            }

            if let Some(ref branch) = metadata.git_branch {
                if branch.len() > 100 {
                    errors.push("Git branch name cannot exceed 100 characters".to_string());
                }
            }

            if let Some(ref commit) = metadata.git_commit {
                if commit.len() > 64 {
                    errors.push("Git commit hash cannot exceed 64 characters".to_string());
                }
            }
        }

        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }

    /// Convert request to response structure
    pub fn to_response(&self) -> HookSessionResponse {
        HookSessionResponse {
            id: Uuid::new_v4(),
            project_id: self.project_id,
            start_time: chrono::Utc::now().timestamp_millis(),
            end_time: None,
            status: SessionStatus::Active,
            event_count: 0,
            error_count: 0,
            metadata: self.metadata.clone(),
        }
    }
}

impl HookSessionUpdateRequest {
    /// Validate the session update request
    pub fn validate(&self, current_session: &HookSessionResponse) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Status transition validation
        if let Some(ref new_status) = self.status {
            if !Self::is_valid_transition(&current_session.status, new_status) {
                errors.push(format!(
                    "Invalid status transition from {:?} to {:?}",
                    current_session.status, new_status
                ));
            }
        }

        // End time validation
        if let Some(end_time) = self.end_time {
            if end_time <= current_session.start_time {
                errors.push("End time must be after start time".to_string());
            }

            // If transitioning to completed/abandoned, end time should be provided
            if let Some(ref status) = self.status {
                if matches!(status, SessionStatus::Completed | SessionStatus::Abandoned) && end_time == 0 {
                    errors.push("End time is required when completing or abandoning a session".to_string());
                }
            }
        }

        // Metadata validation (similar to creation)
        if let Some(ref metadata) = self.metadata {
            if let Some(ref title) = metadata.title {
                if title.is_empty() {
                    errors.push("Session title cannot be empty".to_string());
                } else if title.len() > 200 {
                    errors.push("Session title cannot exceed 200 characters".to_string());
                }
            }

            if let Some(ref description) = metadata.description {
                if description.len() > 1000 {
                    errors.push("Session description cannot exceed 1000 characters".to_string());
                }
            }

            if let Some(ref tags) = metadata.tags {
                if tags.len() > 20 {
                    errors.push("Session cannot have more than 20 tags".to_string());
                }
            }
        }

        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }

    /// Check if status transition is valid
    fn is_valid_transition(current: &SessionStatus, new: &SessionStatus) -> bool {
        match (current, new) {
            (SessionStatus::Active, SessionStatus::Completed) => true,
            (SessionStatus::Active, SessionStatus::Abandoned) => true,
            (SessionStatus::Completed, _) => false, // Terminal state
            (SessionStatus::Abandoned, _) => false, // Terminal state
            _ => current == new, // Same status is allowed
        }
    }

    /// Apply update to existing session
    pub fn apply_to(&self, session: &mut HookSessionResponse) {
        if let Some(ref status) = self.status {
            session.status = status.clone();
        }

        if let Some(end_time) = self.end_time {
            session.end_time = Some(end_time);
        } else if let Some(ref status) = self.status {
            // Automatically set end time if transitioning to terminal state
            if matches!(status, SessionStatus::Completed | SessionStatus::Abandoned) && session.end_time.is_none() {
                session.end_time = Some(chrono::Utc::now().timestamp_millis());
            }
        }

        if let Some(ref metadata) = self.metadata {
            session.metadata = Some(metadata.clone());
        }
    }
}

impl HookSessionQuery {
    /// Validate query parameters
    pub fn validate(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Pagination validation
        if let Some(limit) = self.limit {
            if limit < 1 || limit > 100 {
                errors.push("Limit must be between 1 and 100".to_string());
            }
        }

        if let Some(offset) = self.offset {
            if offset < 0 {
                errors.push("Offset must be non-negative".to_string());
            }
        }

        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }

    /// Get effective limit with default
    pub fn get_limit(&self) -> i32 {
        self.limit.unwrap_or(20)
    }

    /// Get effective offset with default
    pub fn get_offset(&self) -> i32 {
        self.offset.unwrap_or(0)
    }
}

impl SessionStatus {
    /// Check if the session is in a terminal state
    pub fn is_terminal(&self) -> bool {
        matches!(self, SessionStatus::Completed | SessionStatus::Abandoned)
    }

    /// Check if the session is active
    pub fn is_active(&self) -> bool {
        matches!(self, SessionStatus::Active)
    }
}

impl HookSessionResponse {
    /// Calculate session duration in milliseconds
    pub fn duration(&self) -> Option<i64> {
        self.end_time.map(|end| end - self.start_time)
    }

    /// Check if session has any errors
    pub fn has_errors(&self) -> bool {
        self.error_count > 0
    }

    /// Calculate error rate (0.0 to 1.0)
    pub fn error_rate(&self) -> f64 {
        if self.event_count == 0 {
            0.0
        } else {
            self.error_count as f64 / self.event_count as f64
        }
    }

    /// Update event counts
    pub fn increment_events(&mut self, is_error: bool) {
        self.event_count += 1;
        if is_error {
            self.error_count += 1;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_session_request_validation() {
        let mut request = HookSessionRequest {
            project_id: Uuid::new_v4(),
            metadata: None,
        };

        // Request without metadata should pass
        assert!(request.validate().is_ok());

        // Request with valid metadata should pass
        request.metadata = Some(SessionMetadata {
            title: Some("Test Session".to_string()),
            description: Some("A test session".to_string()),
            tags: Some(vec!["test".to_string(), "development".to_string()]),
            git_branch: Some("feature/test".to_string()),
            git_commit: Some("abc123".to_string()),
        });
        assert!(request.validate().is_ok());

        // Request with oversized title should fail
        request.metadata.as_mut().unwrap().title = Some("a".repeat(201));
        assert!(request.validate().is_err());
    }

    #[test]
    fn test_session_status_transitions() {
        let session = HookSessionResponse {
            id: Uuid::new_v4(),
            project_id: Uuid::new_v4(),
            start_time: 1000,
            end_time: None,
            status: SessionStatus::Active,
            event_count: 0,
            error_count: 0,
            metadata: None,
        };

        // Valid transitions from active
        let update1 = HookSessionUpdateRequest {
            status: Some(SessionStatus::Completed),
            end_time: Some(2000),
            metadata: None,
        };
        assert!(update1.validate(&session).is_ok());

        let update2 = HookSessionUpdateRequest {
            status: Some(SessionStatus::Abandoned),
            end_time: Some(2000),
            metadata: None,
        };
        assert!(update2.validate(&session).is_ok());

        // Invalid end time should fail
        let update3 = HookSessionUpdateRequest {
            status: Some(SessionStatus::Completed),
            end_time: Some(500), // Before start time
            metadata: None,
        };
        assert!(update3.validate(&session).is_err());
    }

    #[test]
    fn test_session_status_terminal_check() {
        assert!(!SessionStatus::Active.is_terminal());
        assert!(SessionStatus::Completed.is_terminal());
        assert!(SessionStatus::Abandoned.is_terminal());

        assert!(SessionStatus::Active.is_active());
        assert!(!SessionStatus::Completed.is_active());
        assert!(!SessionStatus::Abandoned.is_active());
    }

    #[test]
    fn test_session_metrics() {
        let mut session = HookSessionResponse {
            id: Uuid::new_v4(),
            project_id: Uuid::new_v4(),
            start_time: 1000,
            end_time: Some(2000),
            status: SessionStatus::Completed,
            event_count: 10,
            error_count: 2,
            metadata: None,
        };

        assert_eq!(session.duration(), Some(1000));
        assert!(session.has_errors());
        assert_eq!(session.error_rate(), 0.2);

        session.increment_events(false);
        assert_eq!(session.event_count, 11);
        assert_eq!(session.error_count, 2);

        session.increment_events(true);
        assert_eq!(session.event_count, 12);
        assert_eq!(session.error_count, 3);
    }
}
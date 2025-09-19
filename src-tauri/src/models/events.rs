use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use uuid::Uuid;

/// Hook event metadata structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookEventMetadata {
    pub version: Option<String>,
    pub environment: Option<String>,
    #[serde(rename = "userId")]
    pub user_id: Option<String>,
    pub tags: Option<Vec<String>>,
}

/// Hook event request structure for POST /api/events
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookEventRequest {
    #[serde(rename = "type")]
    pub event_type: HookEventType,
    #[serde(rename = "hookName")]
    pub hook_name: String,
    #[serde(rename = "projectId")]
    pub project_id: Uuid,
    #[serde(rename = "sessionId")]
    pub session_id: Uuid,
    pub duration: Option<i64>,
    pub success: Option<bool>,
    pub payload: HashMap<String, serde_json::Value>,
    pub metadata: Option<HookEventMetadata>,
}

/// Hook event response structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookEventResponse {
    pub id: Uuid,
    pub timestamp: i64,
    #[serde(rename = "type")]
    pub event_type: HookEventType,
    #[serde(rename = "hookName")]
    pub hook_name: String,
    #[serde(rename = "projectId")]
    pub project_id: Uuid,
    #[serde(rename = "sessionId")]
    pub session_id: Uuid,
    pub duration: Option<i64>,
    pub success: Option<bool>,
    pub payload: HashMap<String, serde_json::Value>,
    pub metadata: Option<HookEventMetadata>,
}

/// Hook event types enum
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum HookEventType {
    Start,
    Complete,
    Error,
    Config,
}

/// Batch event request for POST /api/events/batch
#[derive(Debug, Serialize, Deserialize)]
pub struct BatchEventRequest {
    pub events: Vec<HookEventRequest>,
}

/// Batch event response
#[derive(Debug, Serialize, Deserialize)]
pub struct BatchEventResponse {
    pub created: i32,
    pub failed: i32,
    pub errors: Vec<BatchError>,
}

/// Batch operation error details
#[derive(Debug, Serialize, Deserialize)]
pub struct BatchError {
    pub index: usize,
    pub error: String,
}

/// Hook events collection response for GET /api/events
#[derive(Debug, Serialize, Deserialize)]
pub struct HookEventsResponse {
    pub events: Vec<HookEventResponse>,
    #[serde(rename = "totalCount")]
    pub total_count: i32,
    #[serde(rename = "hasMore")]
    pub has_more: bool,
}

/// Query parameters for GET /api/events
#[derive(Debug, Deserialize)]
pub struct HookEventQuery {
    #[serde(rename = "projectId")]
    pub project_id: Option<Uuid>,
    #[serde(rename = "sessionId")]
    pub session_id: Option<Uuid>,
    #[serde(rename = "hookName")]
    pub hook_name: Option<String>,
    #[serde(rename = "startTime")]
    pub start_time: Option<i64>,
    #[serde(rename = "endTime")]
    pub end_time: Option<i64>,
    pub limit: Option<i32>,
    pub offset: Option<i32>,
}

impl HookEventRequest {
    /// Validate the event request according to API contract
    pub fn validate(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Hook name validation
        if self.hook_name.is_empty() {
            errors.push("Hook name cannot be empty".to_string());
        }

        if self.hook_name.len() > 100 {
            errors.push("Hook name cannot exceed 100 characters".to_string());
        }

        // Type-specific validation
        match self.event_type {
            HookEventType::Complete => {
                if let Some(duration) = self.duration {
                    if duration < 0 {
                        errors.push("Duration must be non-negative".to_string());
                    }
                }

                if self.success.is_none() {
                    errors.push("Success status is required for complete events".to_string());
                }
            }
            HookEventType::Start => {
                if self.duration.is_some() {
                    errors.push("Duration should not be specified for start events".to_string());
                }
            }
            _ => {}
        }

        // Metadata validation
        if let Some(ref metadata) = self.metadata {
            if let Some(ref tags) = metadata.tags {
                if tags.len() > 50 {
                    errors.push("Cannot have more than 50 tags".to_string());
                }

                for tag in tags {
                    if tag.len() > 50 {
                        errors.push(format!("Tag '{}' exceeds 50 characters", tag));
                    }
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
    pub fn to_response(&self) -> HookEventResponse {
        HookEventResponse {
            id: Uuid::new_v4(),
            timestamp: chrono::Utc::now().timestamp_millis(),
            event_type: self.event_type.clone(),
            hook_name: self.hook_name.clone(),
            project_id: self.project_id,
            session_id: self.session_id,
            duration: self.duration,
            success: self.success,
            payload: self.payload.clone(),
            metadata: self.metadata.clone(),
        }
    }
}

impl HookEventQuery {
    /// Validate query parameters
    pub fn validate(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Time range validation
        if let (Some(start), Some(end)) = (self.start_time, self.end_time) {
            if end <= start {
                errors.push("End time must be after start time".to_string());
            }
        }

        // Pagination validation
        if let Some(limit) = self.limit {
            if limit < 1 || limit > 1000 {
                errors.push("Limit must be between 1 and 1000".to_string());
            }
        }

        if let Some(offset) = self.offset {
            if offset < 0 {
                errors.push("Offset must be non-negative".to_string());
            }
        }

        // Hook name validation
        if let Some(ref hook_name) = self.hook_name {
            if hook_name.is_empty() {
                errors.push("Hook name filter cannot be empty".to_string());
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
        self.limit.unwrap_or(100)
    }

    /// Get effective offset with default
    pub fn get_offset(&self) -> i32 {
        self.offset.unwrap_or(0)
    }
}

impl BatchEventRequest {
    /// Validate batch request
    pub fn validate(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        if self.events.is_empty() {
            errors.push("Batch must contain at least one event".to_string());
        }

        if self.events.len() > 100 {
            errors.push("Batch cannot contain more than 100 events".to_string());
        }

        // Validate individual events
        for (index, event) in self.events.iter().enumerate() {
            if let Err(event_errors) = event.validate() {
                for error in event_errors {
                    errors.push(format!("Event {}: {}", index, error));
                }
            }
        }

        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_hook_event_request_validation() {
        let mut request = HookEventRequest {
            event_type: HookEventType::Start,
            hook_name: "test-hook".to_string(),
            project_id: Uuid::new_v4(),
            session_id: Uuid::new_v4(),
            duration: None,
            success: None,
            payload: HashMap::new(),
            metadata: None,
        };

        // Valid request should pass
        assert!(request.validate().is_ok());

        // Empty hook name should fail
        request.hook_name = "".to_string();
        assert!(request.validate().is_err());

        // Reset hook name
        request.hook_name = "test-hook".to_string();

        // Complete event without success status should fail
        request.event_type = HookEventType::Complete;
        assert!(request.validate().is_err());

        // Complete event with success status should pass
        request.success = Some(true);
        assert!(request.validate().is_ok());

        // Negative duration should fail
        request.duration = Some(-100);
        assert!(request.validate().is_err());
    }

    #[test]
    fn test_hook_event_query_validation() {
        let mut query = HookEventQuery {
            project_id: Some(Uuid::new_v4()),
            session_id: None,
            hook_name: None,
            start_time: Some(1000),
            end_time: Some(2000),
            limit: Some(50),
            offset: Some(0),
        };

        // Valid query should pass
        assert!(query.validate().is_ok());

        // Invalid time range should fail
        query.end_time = Some(500);
        assert!(query.validate().is_err());

        // Reset time range
        query.end_time = Some(2000);

        // Invalid limit should fail
        query.limit = Some(2000);
        assert!(query.validate().is_err());

        // Invalid offset should fail
        query.limit = Some(50);
        query.offset = Some(-1);
        assert!(query.validate().is_err());
    }

    #[test]
    fn test_batch_event_request_validation() {
        let event = HookEventRequest {
            event_type: HookEventType::Start,
            hook_name: "test-hook".to_string(),
            project_id: Uuid::new_v4(),
            session_id: Uuid::new_v4(),
            duration: None,
            success: None,
            payload: HashMap::new(),
            metadata: None,
        };

        // Valid batch should pass
        let batch = BatchEventRequest {
            events: vec![event.clone()],
        };
        assert!(batch.validate().is_ok());

        // Empty batch should fail
        let empty_batch = BatchEventRequest {
            events: vec![],
        };
        assert!(empty_batch.validate().is_err());

        // Oversized batch should fail
        let oversized_batch = BatchEventRequest {
            events: vec![event; 101],
        };
        assert!(oversized_batch.validate().is_err());
    }
}
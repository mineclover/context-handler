use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Project context request structure for POST /api/projects
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectRequest {
    pub name: String,
    pub description: Option<String>,
    #[serde(rename = "gitRepository")]
    pub git_repository: Option<String>,
    #[serde(rename = "gitBranch")]
    pub git_branch: Option<String>,
    pub tags: Option<Vec<String>>,
}

/// Project context response structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectResponse {
    pub id: Uuid,
    pub name: String,
    pub description: Option<String>,
    #[serde(rename = "gitRepository")]
    pub git_repository: Option<String>,
    #[serde(rename = "gitBranch")]
    pub git_branch: Option<String>,
    pub tags: Option<Vec<String>>,
    #[serde(rename = "createdAt")]
    pub created_at: i64,
    #[serde(rename = "isActive")]
    pub is_active: bool,
    #[serde(rename = "lastActiveAt")]
    pub last_active_at: i64,
}

/// Projects collection response for GET /api/projects
#[derive(Debug, Serialize, Deserialize)]
pub struct ProjectsResponse {
    pub projects: Vec<ProjectResponse>,
}

impl ProjectRequest {
    /// Validate the project request according to API contract
    pub fn validate(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Name validation
        if self.name.is_empty() {
            errors.push("Project name cannot be empty".to_string());
        }

        if self.name.len() > 100 {
            errors.push("Project name cannot exceed 100 characters".to_string());
        }

        // Description validation
        if let Some(ref description) = self.description {
            if description.len() > 500 {
                errors.push("Project description cannot exceed 500 characters".to_string());
            }
        }

        // Tags validation
        if let Some(ref tags) = self.tags {
            if tags.len() > 20 {
                errors.push("Project cannot have more than 20 tags".to_string());
            }

            for tag in tags {
                if tag.len() > 30 {
                    errors.push(format!("Tag '{}' exceeds 30 characters", tag));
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
    pub fn to_response(&self) -> ProjectResponse {
        ProjectResponse {
            id: Uuid::new_v4(),
            name: self.name.clone(),
            description: self.description.clone(),
            git_repository: self.git_repository.clone(),
            git_branch: self.git_branch.clone(),
            tags: self.tags.clone(),
            created_at: chrono::Utc::now().timestamp_millis(),
            is_active: true,
            last_active_at: chrono::Utc::now().timestamp_millis(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_project_request_validation() {
        let mut request = ProjectRequest {
            name: "Test Project".to_string(),
            description: Some("A test project".to_string()),
            git_repository: Some("https://github.com/user/repo".to_string()),
            git_branch: Some("main".to_string()),
            tags: Some(vec!["test".to_string()]),
        };

        // Valid request should pass
        assert!(request.validate().is_ok());

        // Empty name should fail
        request.name = "".to_string();
        assert!(request.validate().is_err());

        // Reset name
        request.name = "Test Project".to_string();

        // Long description should fail
        request.description = Some("a".repeat(501));
        assert!(request.validate().is_err());

        // Long name should fail
        request.name = "a".repeat(101);
        request.description = Some("Test".to_string());
        assert!(request.validate().is_err());
    }

    #[test]
    fn test_project_to_response() {
        let request = ProjectRequest {
            name: "Test Project".to_string(),
            description: Some("A test project".to_string()),
            git_repository: None,
            git_branch: None,
            tags: None,
        };

        let response = request.to_response();

        assert_eq!(response.name, "Test Project");
        assert_eq!(response.description, Some("A test project".to_string()));
        assert!(response.is_active);
        assert!(response.created_at > 0);
        assert!(response.last_active_at > 0);
    }
}
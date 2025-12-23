# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Custom error types for structured error handling
  - `OneAPIError` - Base error class
  - `AuthenticationError` - Authentication failures
  - `RateLimitError` - Rate limit exceeded
  - `InvalidRequestError` - Invalid request parameters
  - `ProviderNotFoundError` - No provider for model
  - `ProviderError` - Provider-specific errors
  - `TimeoutError` - Request timeout
  - `NotSupportedError` - Unsupported feature
  - `ContentFilterError` - Content filtered
- Logger system with customizable implementation
- Retry utility with exponential backoff
- Unit tests for core modules
- GitHub Actions CI/CD workflows
- CONTRIBUTING.md with contribution guidelines
- Added GLM (智谱 AI) provider support
- Added Kimi (Moonshot AI) provider support
- Multimodal support for images, files, and audio
- Claude 4.x model support (claude-sonnet-4-5)

## [0.1.0] - 2024-12-20

### Added
- Initial release
- OpenAI provider support
- Anthropic (Claude) provider support
- Google Gemini provider support
- Deepseek provider support
- Qwen (通义千问) provider support
- OpenAI-compatible REST API
- TypeScript SDK with streaming support
- Model routing based on model name prefix
- Configuration via environment variables

### Features
- Unified API interface for multiple AI providers
- SSE streaming response support
- API key authentication
- Auto-routing based on model name

[Unreleased]: https://github.com/one-api/one/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/one-api/one/releases/tag/v0.1.0

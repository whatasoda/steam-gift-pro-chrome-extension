# Changelog

## 1.6.0 - 2026-07-28

### Added

- Added Retina PNG screenshots for Steam inventory gift cards.
- Added localized Steam header downloads directly from gift cards.
- Added independent filename templates for thumbnails and screenshots.
- Added full-resolution sender avatars with a timed low-resolution fallback.

### Changed

- Gift received dates now include an inferred year.
- Screenshot layout omits gift activation status and controls.
- Image loading now supports Steam's Akamai and Fastly delivery paths without page-level CORS requests.

### Fixed

- Fixed screenshot downloads failing on Windows when Blob URLs were revoked too early.
- Fixed Steam CDN images causing `invalid-image-url` failures on Fastly-backed pages.

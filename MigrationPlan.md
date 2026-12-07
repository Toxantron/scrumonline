# ScrumOnline Migration Plan

This document outlines the minimal migration plan to keep the ScrumOnline application alive and functional, addressing critical issues while maintaining compatibility with the existing codebase.

## Current State Assessment

### Critical Issues
- **PHP 7.x**: Deprecated and no longer supported (EOL since 2023)
- **AngularJS 1.6**: End-of-life since 2021, no security updates
- **Security Vulnerabilities**: Outdated security practices
- **Database Compatibility**: MySQL 5.7+ compatibility issues

## Immediate Priorities

1. **Security Updates**: Apply critical security patches
2. **PHP Compatibility**: Upgrade to supported PHP version (8.5 or 8.6)
3. **Angular Compatibility**: Make minimal updates to keep AngularJS working
4. **Database Compatibility**: Ensure MySQL compatibility
5. **DevOps Environment**: Setup development containers for validation

## Minimal Migration Steps

### Phase 1: Security & Compatibility (Weeks 1-2)

**Status: completed (December 2026).** PHP 8.6, MySQL 8.0 and all composer
dependencies are up to date and the DevOps container stack is running. On top
of that the backend was hardened: whitelisted API routing with JSON error
responses, HMAC-SHA256 session tokens with constant-time comparison and a
configurable salt, `SameSite`/`Secure` cookie flags (CSRF mitigation for the
cookie based API), input validation for all write endpoints, SSRF hardening
of the JIRA proxy, XSS escaping of the member name cookie, baseline security
headers, and PHP 8 compatibility guards in the statistics plugins.
Remaining follow-ups for Phase 2: a real Content-Security-Policy and token
based CSRF protection together with the AngularJS update, and replacing the
outdated CDN builds (jQuery 2.2.4, AngularJS 1.6.4).

#### PHP Upgrade
- Upgrade from PHP 7.x to PHP 8.5 or 8.6 (minimal changes required)
- Update configuration files for PHP 8.5/8.6 compatibility
- Ensure all existing PHP functions still work

#### Security Patches
- Update all third-party libraries to latest versions
- Apply security patches for known vulnerabilities
- Implement basic security headers
- Add CSRF protection to forms

#### Database Compatibility
- Ensure MySQL 5.7+ compatibility
- Update database connection handling
- Test all database queries for compatibility

#### DevOps Environment Setup
- Setup Docker development containers (LAMP stack)
- Configure frontend build process
- Load workspace into container environment
- Implement automated testing infrastructure

### Phase 2: AngularJS Maintenance (Weeks 3-4)

#### AngularJS Updates
- Update AngularJS to latest 1.6.x version (1.6.14+) for security fixes
- Apply security patches for AngularJS
- Ensure all existing functionality works

#### Compatibility Fixes
- Fix any compatibility issues with modern browsers
- Ensure mobile responsiveness still works
- Test on current browser versions

### Phase 3: Testing & Validation (Weeks 5-6)

#### Quality Assurance
- Run existing tests (if any)
- Manual testing of all core features
- Test on different browsers and devices
- Performance testing

#### Documentation Updates
- Update documentation for new versions
- Document any breaking changes

## Technical Requirements

### PHP Requirements
- PHP 8.5 or 8.6 (minimum)
- Compatible with existing PHP 7.x codebase
- Minimal code changes required

### Database Requirements
- MySQL 5.7+ (or MariaDB equivalent)
- Backward compatibility with existing schema

### Frontend Requirements
- AngularJS 1.6.x (latest security version)
- Modern browser compatibility

### DevOps Requirements
- Docker development containers (LAMP stack)
- Frontend build process automation
- Workspace loading into container environment
- Automated testing infrastructure

## Risk Mitigation

### Critical Risks
- **Security Vulnerabilities**: Apply all available patches immediately
- **Compatibility Issues**: Test thoroughly before deployment
- **Performance Degradation**: Monitor and optimize as needed

## Success Criteria

1. **Security**: No known security vulnerabilities
2. **Compatibility**: Works on modern browsers
3. **Functionality**: All existing features work as expected
4. **Maintainability**: Codebase remains stable for future updates

## Timeline

### Week 1-2: Security & Compatibility Updates
- PHP 8.5/8.6 upgrade and testing
- Security patches implementation
- Database compatibility checks

### Week 3-4: AngularJS Maintenance
- AngularJS security updates
- Browser compatibility fixes
- Mobile responsiveness verification

### Week 5-6: Testing & Validation
- Comprehensive testing
- Performance validation
- Documentation updates

## Post-Migration Support

- 2 weeks of maintenance and bug fixes
- Performance monitoring
- Security validation
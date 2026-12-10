# App modularization

This branch introduces separate modules for:

- `theme.css` — six reusable South African flag theme colors and save/delete control styles
- `app-enhancements.js` — explicit save behavior for Link in Bio and persistent browser media storage with delete controls

## Integration

Load these modules on the existing page:

```html
<link rel="stylesheet" href="./theme.css">
<script src="./app-enhancements.js"></script>
```

The enhancement module augments the current single-file app without replacing existing profile, calendar, diary, Firebase, or routing logic.

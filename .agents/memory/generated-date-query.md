---
name: Generated date query boundaries
description: OpenAPI date query parameters may validate as Date objects server-side even though browsers send URL strings.
---

Normalize date query strings into Date objects before passing them to generated Zod query schemas, and convert database calendar dates back to API dates before response parsing.

**Why:** The generated client/server types split URL transport values from response date values, so validating raw Express query strings can reject otherwise valid calendar filters.

**How to apply:** Check every new date-based query route at the request boundary and keep calendar-only storage timezone-safe.
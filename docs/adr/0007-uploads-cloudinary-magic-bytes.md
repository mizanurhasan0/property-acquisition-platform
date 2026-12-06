# 0007. Uploads via Cloudinary with magic-byte validation, optional for submission

**Status:** Accepted

## Context

Photos and PDFs (lease, energy certificate) speed up assessment, but every upload endpoint is an attack surface (spoofed content types, oversized bodies, storage abuse) and third-party storage can be down. The primary goal is to capture the lead.

## Decision

- Files go through `POST /uploads` (public, rate limited, multipart) and are stored in Cloudinary; the lead stores only descriptors (`url`, `publicId`, `kind`, name, size).
- The server validates extension, declared MIME, size and the **magic bytes** of the content (JPEG, PNG, WebP, PDF) with a small in-house detector; the declared type is never trusted.
- Uploads are **optional**. Without Cloudinary credentials the endpoint answers 503 and the form says so and lets the visitor continue. A failed file never blocks submission: pressing "Next" again continues without it.
- Files are uploaded as soon as chosen (progress shown), so the final submit stays a small JSON request. Removing a file removes it from the lead payload.

## Consequences

- (+) A storage or credentials problem costs attachments, never leads.
- (+) Content sniffing blocks renamed executables and HTML; no image-processing library on our server.
- (-) Abandoned uploads leave orphans in Cloudinary; no cleanup job exists yet.
- (-) Uploads are unauthenticated by design (visitors have no account); abuse protection is rate limiting plus size and count limits only.
- (-) The e2e stack runs without Cloudinary, so the happy path of real uploads is not covered end to end (unit tests cover validation).

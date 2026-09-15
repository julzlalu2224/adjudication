@component('mail::message')
# New Contact Form Submission

**Name:** {{ $submission['name'] }}
@if (!empty($submission['company']))
**Company:** {{ $submission['company'] }}
@endif
**Email:** {{ $submission['email'] }}
@if (!empty($submission['phone']))
**Phone:** {{ $submission['phone'] }}
@endif
@if (!empty($submission['subject']))
**Subject:** {{ $submission['subject'] }}
@endif

**Message:**

{{ $submission['message'] }}

---

Submitted via the public Contact form at {{ config('services.frontend.url') }}/contact.
@endcomponent

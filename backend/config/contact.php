<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Public contact form recipient
    |--------------------------------------------------------------------------
    |
    | Where public Contact page submissions are delivered. Deliberately kept
    | separate from mail.from.address (MAIL_FROM_ADDRESS) — that's the sender
    | identity outgoing mail is sent *as*, this is the destination Contact
    | submissions are routed *to*. They currently happen to share the same
    | official office address, but are independent configuration concerns,
    | so each has its own env variable rather than one implying the other.
    |
    */

    'recipient_email' => env('CONTACT_RECIPIENT_EMAIL', env('MAIL_FROM_ADDRESS')),

];

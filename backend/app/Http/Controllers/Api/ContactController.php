<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Mail\ContactMessageMail;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\HttpFoundation\Response;

class ContactController extends Controller
{
    /**
     * Public Contact page submission. Recipient comes only from trusted
     * config (never the request) — the visitor's own email is used solely
     * as the Reply-To address on the outgoing mail, never as a header the
     * request can otherwise influence. Sent synchronously: if Mail::send()
     * throws, we report a real failure rather than a fake success.
     */
    public function store(ContactRequest $request): JsonResponse
    {
        $recipient = config('contact.recipient_email');

        try {
            Mail::to($recipient)->send(new ContactMessageMail($request->validated()));
        } catch (\Throwable $e) {
            Log::error('Contact form delivery failed.', ['exception' => $e->getMessage()]);

            return response()->json([
                'message' => 'Sorry, your message could not be sent right now. Please try again shortly or contact us by phone.',
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }

        return response()->json([
            'message' => 'Thank you. Your message has been sent.',
        ]);
    }
}

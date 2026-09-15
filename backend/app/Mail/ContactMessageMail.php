<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Public Contact page submission, sent to the configured office recipient
 * (config('contact.recipient_email'), from config/contact.php). Deliberately
 * NOT ShouldQueue — there
 * is no queue worker running in this stack (QUEUE_CONNECTION=database has a
 * jobs table, but no `queue:work` process consumes it), so a queued mail
 * here would simply sit unsent. Contact volume doesn't need queuing.
 */
class ContactMessageMail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  array{name: string, company: ?string, email: string, phone: ?string, subject: ?string, message: string}  $submission
     */
    public function __construct(public array $submission) {}

    public function envelope(): Envelope
    {
        $subject = $this->submission['subject'] ?? null;

        return new Envelope(
            subject: $subject !== null && $subject !== ''
                ? "Contact form: {$subject}"
                : 'New contact form submission',
            replyTo: [$this->submission['email']],
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.contact-message',
            with: ['submission' => $this->submission],
        );
    }
}

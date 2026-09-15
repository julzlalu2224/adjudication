<?php

namespace Tests\Feature;

use App\Mail\ContactMessageMail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ContactTest extends TestCase
{
    use RefreshDatabase;

    private array $validPayload = [
        'name' => 'Thomas Whitfield',
        'company' => 'Whitfield Contractors Ltd',
        'email' => 'thomas@whitfieldcontracts.co.uk',
        'phone' => '+44 7700 900847',
        'subject' => 'New adjudication — payment dispute',
        'message' => 'We have a payment dispute we would like to discuss.',
    ];

    public function test_a_valid_unauthenticated_submission_is_accepted(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/contact', $this->validPayload);

        $response->assertOk();
        $response->assertJsonPath('message', 'Thank you. Your message has been sent.');
    }

    public function test_the_mailable_is_sent(): void
    {
        Mail::fake();

        $this->postJson('/api/contact', $this->validPayload)->assertOk();

        Mail::assertSent(ContactMessageMail::class);
    }

    public function test_it_is_sent_to_the_configured_recipient_not_the_visitor(): void
    {
        Mail::fake();
        config(['contact.recipient_email' => 'office@adjudicationservices.co.uk']);

        $this->postJson('/api/contact', $this->validPayload)->assertOk();

        Mail::assertSent(ContactMessageMail::class, function (ContactMessageMail $mail) {
            return $mail->hasTo('office@adjudicationservices.co.uk')
                && ! $mail->hasTo($this->validPayload['email']);
        });
    }

    public function test_visitor_input_cannot_redirect_the_recipient(): void
    {
        Mail::fake();
        config(['contact.recipient_email' => 'office@adjudicationservices.co.uk']);

        // Even if a caller sends extra fields that happen to share a name
        // with mail concerns, only the trusted config value is ever used —
        // there is no "to"/"recipient" field the request can populate at all.
        $this->postJson('/api/contact', $this->validPayload + [
            'to' => 'attacker@evil.example',
            'recipient' => 'attacker@evil.example',
        ])->assertOk();

        Mail::assertSent(ContactMessageMail::class, function (ContactMessageMail $mail) {
            return $mail->hasTo('office@adjudicationservices.co.uk');
        });
    }

    public function test_the_visitor_email_is_used_as_reply_to(): void
    {
        Mail::fake();

        $this->postJson('/api/contact', $this->validPayload)->assertOk();

        Mail::assertSent(ContactMessageMail::class, function (ContactMessageMail $mail) {
            return $mail->hasReplyTo($this->validPayload['email']);
        });
    }

    public function test_name_is_required(): void
    {
        Mail::fake();

        $this->postJson('/api/contact', array_merge($this->validPayload, ['name' => '']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    public function test_message_is_required(): void
    {
        Mail::fake();

        $this->postJson('/api/contact', array_merge($this->validPayload, ['message' => '']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['message']);
    }

    public function test_malformed_email_is_rejected(): void
    {
        Mail::fake();

        $this->postJson('/api/contact', array_merge($this->validPayload, ['email' => 'not-an-email']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_company_phone_and_subject_are_optional(): void
    {
        Mail::fake();

        $minimal = [
            'name' => 'Thomas Whitfield',
            'email' => 'thomas@whitfieldcontracts.co.uk',
            'message' => 'We have a payment dispute we would like to discuss.',
        ];

        $this->postJson('/api/contact', $minimal)->assertOk();
    }

    public function test_no_authentication_is_required(): void
    {
        Mail::fake();

        // Deliberately no actingAs()/token — this must be a public endpoint.
        $this->postJson('/api/contact', $this->validPayload)->assertOk();
    }

    public function test_it_does_not_persist_anything_to_the_database(): void
    {
        Mail::fake();

        $this->postJson('/api/contact', $this->validPayload)->assertOk();

        // No contact-inquiry table/model exists in this codebase by design
        // (Option A was chosen specifically because it needed none) — this
        // is a smoke check that nothing was silently added to make one.
        $this->assertDatabaseCount('activity_logs', 0);
    }
}

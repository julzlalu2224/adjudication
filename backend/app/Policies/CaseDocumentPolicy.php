<?php

namespace App\Policies;

use App\Models\CaseDocument;
use App\Models\User;

class CaseDocumentPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return null;
    }

    public function view(User $user, CaseDocument $document): bool
    {
        if ($user->isStaff()) {
            return true;
        }

        // Clients: must own the case AND the document must be client-visible.
        $ownsCase = $user->isClient()
            && $user->company_id === $document->case->client_company_id;

        return $ownsCase && in_array($document->visibility, ['client_visible', 'shared'], true);
    }

    public function delete(User $user, CaseDocument $document): bool
    {
        // Only staff may delete documents in the MVP.
        return $user->isStaff();
    }
}

<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            'cases.view', 'cases.manage',
            'clients.view', 'clients.manage',
            'documents.view', 'documents.manage',
            'workflow.manage',
            'parties.manage',
            'activity.view',
            'users.manage',
            'settings.manage',
        ];

        foreach ($permissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        // Reserved future roles created now but left without permissions.
        $roles = [
            'super_admin', 'admin', 'client',
            'adjudicator', 'solicitor', 'expert_witness', 'case_manager',
        ];

        $created = [];
        foreach ($roles as $role) {
            $created[$role] = Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }

        // super_admin bypasses all checks via Gate::before in policies, but give all anyway.
        $created['super_admin']->syncPermissions($permissions);

        $created['admin']->syncPermissions([
            'cases.view', 'cases.manage',
            'clients.view', 'clients.manage',
            'documents.view', 'documents.manage',
            'workflow.manage', 'parties.manage', 'activity.view',
        ]);

        $created['client']->syncPermissions([
            'cases.view', 'documents.view',
        ]);
    }
}

"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { changePassword } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { PASSWORD_MIN } from "@/features/auth/schema";

export function ChangePassword() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">Change password</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>You stay logged in here. Every other device is logged out.</DialogDescription>
        </DialogHeader>
        <AuthForm
          action={changePassword}
          submitLabel="Save new password"
          pendingLabel="Saving"
          fields={[
            { name: "currentPassword", label: "Current password", type: "password", autoComplete: "current-password" },
            { name: "newPassword", label: "New password", type: "password", autoComplete: "new-password", hint: `At least ${PASSWORD_MIN} characters.` },
          ]}
        />
      </DialogContent>
    </Dialog>
  );
}

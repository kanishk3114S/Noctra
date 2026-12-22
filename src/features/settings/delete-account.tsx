"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteAccount } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";

export function DeleteAccount({ email }: { email: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructiveSubtle">Delete account</Button>
      </DialogTrigger>
      <DialogContent role="alertdialog">
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription className="text-pretty wrap-anywhere">
            The login for {email}, every night, every goal and every note will be gone. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        <AuthForm
          action={deleteAccount}
          submitLabel="Delete everything"
          pendingLabel="Deleting"
          submitVariant="destructive"
          fields={[{ name: "password", label: "Your password", type: "password", autoComplete: "current-password" }]}
          cancel={
            <DialogClose asChild>
              <Button variant="secondary">Keep my account</Button>
            </DialogClose>
          }
        />
      </DialogContent>
    </Dialog>
  );
}

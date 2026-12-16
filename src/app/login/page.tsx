import { CrownIcon } from "lucide-react";
import type { Metadata } from "next";

import { LoginForm } from "@/app/login/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const notAdmin = params.error === "not_admin";
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="flex items-center gap-2 font-medium">
        <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <CrownIcon className="size-4" />
        </div>
        Chess Gallery Admin
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>Only accounts with the admin role can sign in.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {notAdmin && (
            <Alert variant="destructive">
              <AlertDescription>The account you signed in with is not an admin.</AlertDescription>
            </Alert>
          )}
          <LoginForm next={next} />
        </CardContent>
      </Card>
    </div>
  );
}

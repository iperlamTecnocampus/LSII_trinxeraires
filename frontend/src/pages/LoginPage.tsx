import { Navigate, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import { GoogleIcon, PlayCircle02Icon } from '@hugeicons/core-free-icons';

import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/auth/useAuth';

export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();

  function handleGuestAccess() {
    navigate('/');
  }

  if (isLoading) {
    return (
      <div className="p-6" role="status">
        {t('common.checkingSession')}
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex items-center gap-2">
            <HugeiconsIcon icon={PlayCircle02Icon} size={32} />
            <span className="text-xl font-semibold">{t('common.appName')}</span>
          </div>

          <CardTitle className="text-2xl">{t('login.title')}</CardTitle>

          <CardDescription>{t('login.description')}</CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col gap-3">
            <Button
              nativeButton={false}
              role="link"
              data-testid="google-login-button"
              render={<a href="/oauth2/authorization/google" />}
              variant="outline"
              className="h-12 w-full justify-start gap-3 rounded-full px-5"
            >
              <HugeiconsIcon icon={GoogleIcon} size={20} />
              {t('login.continueWithGoogle')}
            </Button>
          </div>

          <div className="my-6">
            <Separator />
          </div>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            data-testid="guest-access-button"
            onClick={handleGuestAccess}
          >
            {t('login.continueWithoutAccount')}
          </Button>

          <p className="mt-4 text-center text-xs text-muted-foreground">{t('login.footerNote')}</p>
        </CardContent>
      </Card>
    </div>
  );
}

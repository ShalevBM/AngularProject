const ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'האימייל הזה כבר רשום במערכת',
  'auth/invalid-email': 'כתובת האימייל אינה תקינה',
  'auth/weak-password': 'הסיסמה חלשה מדי (לפחות 6 תווים)',
  'auth/operation-not-allowed': 'הרשמה באימייל וסיסמה אינה מופעלת בפרויקט Firebase. יש להפעיל Email/Password ב-Authentication',
  'auth/user-not-found': 'לא נמצא משתמש עם אימייל זה',
  'auth/wrong-password': 'סיסמה שגויה',
  'auth/invalid-credential': 'אימייל או סיסמה שגויים',
  'auth/too-many-requests': 'יותר מדי ניסיונות. נסה שוב מאוחר יותר',
  'auth/network-request-failed': 'בעיית רשת. בדוק את החיבור לאינטרנט'
};

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: string })?.code;
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }
  return fallback;
}

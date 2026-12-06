import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { createHash, timingSafeEqual } from 'crypto';

function hashToBuffer(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function constantTimeEqual(a: string, b: string): boolean {
  const bufA = hashToBuffer(a);
  const bufB = hashToBuffer(b);
  return timingSafeEqual(bufA, bufB);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string;
        const password = credentials?.password as string;

        if (!email || !password) return null;

        const adminEmail = process.env.ADMIN_EMAIL ?? '';
        const adminPassword = process.env.ADMIN_PASSWORD ?? '';

        if (
          constantTimeEqual(email, adminEmail) &&
          constantTimeEqual(password, adminPassword)
        ) {
          return { id: 'admin', email: adminEmail, name: 'Administrador' };
        }

        return null;
      },
    }),
  ],
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized: async ({ auth: session }) => {
      return !!session;
    },
  },
});
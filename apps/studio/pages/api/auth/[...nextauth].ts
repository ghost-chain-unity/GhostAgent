/**
 * NextAuth configuration
 * GitHub OAuth provider setup for Ghost Agent authentication
 * @module pages/api/auth/[...nextauth]
 */

import NextAuth, { type NextAuthOptions } from 'next-auth';
import GithubProvider from 'next-auth/providers/github';

/**
 * NextAuth configuration options
 * Configures GitHub OAuth provider with environment variables
 */
const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_CLIENT_ID ?? '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/',
    error: '/',
  },
};

export default NextAuth(authOptions);

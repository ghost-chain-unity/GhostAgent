import { useSession, signIn, signOut } from 'next-auth/react';

export default function Page() {
  const { data: session } = useSession();

  async function generate() {
    const res = await fetch(process.env.NEXT_PUBLIC_AGENT_URL + '/generate/project', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'starter', name: 'my-project' })
    });
    const data = await res.json();
    console.log(data);
    alert('Generated: ' + JSON.stringify(data).slice(0,100));
  }

  return (
    <main style={{ padding: 40 }}>
      <h1>LLM Studio</h1>
      {!session && <button onClick={() => signIn('github')}>Sign in with GitHub</button>}
      {session && <>
        <p>Signed in as {session.user.email}</p>
        <button onClick={() => signOut()}>Sign out</button>
        <div style={{ marginTop: 20 }}>
          <button onClick={generate}>Generate Project</button>
        </div>
      </>}
    </main>
  );
}

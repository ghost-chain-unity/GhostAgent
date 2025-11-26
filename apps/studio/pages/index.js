import { useSession, signIn, signOut } from 'next-auth/react';
import {
  SparklesIcon,
  CodeBracketIcon,
  CpuChipIcon,
  BoltIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  RocketLaunchIcon,
  CubeTransparentIcon,
  CommandLineIcon,
  CloudArrowUpIcon,
} from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';
import { Button } from '../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Navbar } from '../components/layout/navbar';

export default function Page() {
  const { data: session, status } = useSession();

  async function generate() {
    const res = await fetch(process.env.NEXT_PUBLIC_AGENT_URL + '/generate/project', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'starter', name: 'my-project' }),
    });
    const data = await res.json();
    console.log(data);
    alert('Generated: ' + JSON.stringify(data).slice(0, 100));
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-dark" />
      <div className="absolute inset-0 bg-mesh-gradient" />
      
      <Navbar variant="glass">
        {!session ? (
          <Button variant="glass-primary" size="sm" onClick={() => signIn('github')}>
            <SparklesIcon className="h-4 w-4" />
            Sign in with GitHub
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {session.user?.email}
            </span>
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        )}
      </Navbar>

      <main className="relative pt-32 pb-20 px-4">
        <div className="max-w-6xl mx-auto">
          <section className="text-center mb-24">
            <Badge variant="glass" size="lg" className="mb-6 inline-flex">
              <SparklesIcon className="h-4 w-4 mr-1" />
              AI-Powered Code Generation
            </Badge>
            
            <h1 className="text-5xl md:text-7xl font-heading font-black mb-6 leading-tight">
              <span className="text-foreground">Build Faster with</span>
              <br />
              <span className="gradient-text">Ghost Agent</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Transform your ideas into production-ready code with the power of AI.
              Generate full-stack projects, fix bugs automatically, and ship faster than ever.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              {session ? (
                <Button variant="brutal" size="lg" onClick={generate}>
                  <RocketLaunchIcon className="h-5 w-5" />
                  Generate Project
                </Button>
              ) : (
                <Button variant="brutal" size="lg" onClick={() => signIn('github')}>
                  <SparklesIcon className="h-5 w-5" />
                  Get Started Free
                </Button>
              )}
              <Button variant="glass" size="lg">
                <CodeBracketIcon className="h-5 w-5" />
                View Demo
              </Button>
            </div>

            <div className="flex items-center justify-center gap-6 mt-10 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-brutal-success" />
                Free to start
              </div>
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-brutal-success" />
                No credit card
              </div>
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-brutal-success" />
                GitHub integration
              </div>
            </div>
          </section>

          <section id="features" className="mb-24">
            <div className="text-center mb-12">
              <Badge variant="brutal" className="mb-4">
                Features
              </Badge>
              <h2 className="text-4xl font-heading font-black mb-4">
                Everything you need to <span className="gradient-text">ship fast</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Powerful AI capabilities wrapped in a beautiful, intuitive interface
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card variant="glass" className="group">
                <CardHeader>
                  <div className="p-3 rounded-xl bg-gradient-primary w-fit mb-4 group-hover:shadow-glow transition-shadow">
                    <CpuChipIcon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-white">Multi-Model AI</CardTitle>
                  <CardDescription className="text-white/60">
                    Powered by DeepSeek, Qwen, and StarCoder models for optimal code generation
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card variant="glass" className="group">
                <CardHeader>
                  <div className="p-3 rounded-xl bg-gradient-primary w-fit mb-4 group-hover:shadow-glow transition-shadow">
                    <BoltIcon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-white">Auto Code Fix</CardTitle>
                  <CardDescription className="text-white/60">
                    Automatically detect and fix bugs, security issues, and performance problems
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card variant="glass" className="group">
                <CardHeader>
                  <div className="p-3 rounded-xl bg-gradient-primary w-fit mb-4 group-hover:shadow-glow transition-shadow">
                    <CubeTransparentIcon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-white">Full-Stack Templates</CardTitle>
                  <CardDescription className="text-white/60">
                    Generate React, Next.js, Node.js, Python, and more with best practices
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card variant="glass" className="group">
                <CardHeader>
                  <div className="p-3 rounded-xl bg-gradient-primary w-fit mb-4 group-hover:shadow-glow transition-shadow">
                    <CommandLineIcon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-white">GitHub Integration</CardTitle>
                  <CardDescription className="text-white/60">
                    Direct integration with GitHub for seamless code deployment and PRs
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card variant="glass" className="group">
                <CardHeader>
                  <div className="p-3 rounded-xl bg-gradient-primary w-fit mb-4 group-hover:shadow-glow transition-shadow">
                    <CloudArrowUpIcon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-white">Decentralized Storage</CardTitle>
                  <CardDescription className="text-white/60">
                    Projects stored on IPFS for immutable, distributed file access
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card variant="glass" className="group">
                <CardHeader>
                  <div className="p-3 rounded-xl bg-gradient-primary w-fit mb-4 group-hover:shadow-glow transition-shadow">
                    <StarIcon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-white">Premium Quality</CardTitle>
                  <CardDescription className="text-white/60">
                    Enterprise-grade code with tests, documentation, and best practices
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </section>

          <section id="how-it-works" className="mb-24">
            <div className="text-center mb-12">
              <Badge variant="glass" className="mb-4">
                <RocketLaunchIcon className="h-4 w-4 mr-1" />
                How It Works
              </Badge>
              <h2 className="text-4xl font-heading font-black mb-4">
                From idea to code in <span className="gradient-text">seconds</span>
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="relative">
                <Card variant="brutal" className="relative z-10">
                  <CardContent className="pt-6">
                    <div className="text-5xl font-heading font-black text-brutal-yellow mb-4">01</div>
                    <h3 className="text-xl font-heading font-bold mb-2">Describe Your Project</h3>
                    <p className="text-muted-foreground">
                      Tell Ghost Agent what you want to build in plain English
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="relative">
                <Card variant="brutal" className="relative z-10">
                  <CardContent className="pt-6">
                    <div className="text-5xl font-heading font-black text-brutal-yellow mb-4">02</div>
                    <h3 className="text-xl font-heading font-bold mb-2">AI Generates Code</h3>
                    <p className="text-muted-foreground">
                      Our multi-model AI creates production-ready code instantly
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="relative">
                <Card variant="brutal" className="relative z-10">
                  <CardContent className="pt-6">
                    <div className="text-5xl font-heading font-black text-brutal-yellow mb-4">03</div>
                    <h3 className="text-xl font-heading font-bold mb-2">Deploy & Iterate</h3>
                    <p className="text-muted-foreground">
                      Download, deploy to GitHub, and continue improving with AI
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>

          <section className="text-center">
            <Card variant="gradient" className="py-16 px-8">
              <h2 className="text-4xl font-heading font-black mb-4">
                Ready to build something amazing?
              </h2>
              <p className="text-lg text-white/80 mb-8 max-w-xl mx-auto">
                Join developers worldwide who are shipping faster with Ghost Agent
              </p>
              <Button
                variant="brutal"
                size="xl"
                onClick={() => (session ? generate() : signIn('github'))}
              >
                {session ? 'Start Building' : 'Get Started Free'}
                <ArrowRightIcon className="h-5 w-5" />
              </Button>
            </Card>
          </section>
        </div>
      </main>

      <footer className="relative border-t border-white/10 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-gradient-primary">
              <SparklesIcon className="h-4 w-4 text-white" />
            </div>
            <span className="font-heading font-bold text-sm">Ghost Agent</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built with AI, for developers who ship fast
          </p>
        </div>
      </footer>
    </div>
  );
}

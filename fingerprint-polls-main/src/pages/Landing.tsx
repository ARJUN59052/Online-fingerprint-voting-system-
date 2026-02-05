import { Link } from 'react-router-dom';
import { 
  Shield, 
  Fingerprint, 
  Lock, 
  CheckCircle2, 
  Vote, 
  BarChart3, 
  Users,
  ArrowRight,
  Smartphone,
  Monitor,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';

const features = [
  {
    icon: Fingerprint,
    title: 'Biometric Authentication',
    description: 'Secure fingerprint and face recognition ensures only verified voters can participate.',
  },
  {
    icon: Lock,
    title: 'End-to-End Encryption',
    description: 'Your vote is encrypted from device to database, ensuring complete privacy.',
  },
  {
    icon: CheckCircle2,
    title: 'One Person, One Vote',
    description: 'Advanced verification prevents duplicate voting while maintaining anonymity.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Results',
    description: 'Watch election results unfold with live updates and transparent counting.',
  },
  {
    icon: Shield,
    title: 'Audit Trail',
    description: 'Complete audit logs ensure election integrity and accountability.',
  },
  {
    icon: Globe,
    title: 'Cross-Platform',
    description: 'Vote securely from any device - Android, iOS, or Windows.',
  },
];

const platforms = [
  { icon: Smartphone, name: 'Mobile', description: 'Android & iOS' },
  { icon: Monitor, name: 'Desktop', description: 'Windows & Mac' },
  { icon: Globe, name: 'Web', description: 'Any Browser' },
];

const stats = [
  { value: '99.9%', label: 'Uptime' },
  { value: '256-bit', label: 'Encryption' },
  { value: '<2s', label: 'Vote Time' },
  { value: '100%', label: 'Verifiable' },
];

export default function Landing() {
  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative overflow-hidden hero-gradient text-primary-foreground">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDF6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        
        <div className="container relative py-24 md:py-32 lg:py-40">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur border border-white/20">
                <Shield className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium">Trusted by Government Bodies</span>
              </div>
              
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                Secure Digital Voting with{' '}
                <span className="text-accent">Fingerprint</span> Authentication
              </h1>
              
              <p className="text-lg md:text-xl text-primary-foreground/80 max-w-xl">
                Cast your vote securely from anywhere. Our biometric verification ensures 
                election integrity while making voting accessible to everyone.
              </p>
              
              <div className="flex flex-wrap gap-4">
                <Button 
                  size="lg" 
                  className="bg-cta hover:bg-cta/90 text-cta-foreground shadow-cta"
                  asChild
                >
                  <Link to="/register">
                    Register to Vote
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-white/30 bg-white/5 hover:bg-white/10 text-white"
                  asChild
                >
                  <Link to="/how-it-works">Learn How It Works</Link>
                </Button>
              </div>

              {/* Platform Icons */}
              <div className="flex items-center gap-6 pt-4">
                {platforms.map((platform) => (
                  <div key={platform.name} className="flex items-center gap-2 text-primary-foreground/60">
                    <platform.icon className="h-5 w-5" />
                    <div className="text-xs">
                      <div className="font-medium text-primary-foreground/80">{platform.name}</div>
                      <div>{platform.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero Visual */}
            <div className="relative hidden lg:block">
              <div className="relative mx-auto w-80 h-80">
                {/* Glowing rings */}
                <div className="absolute inset-0 rounded-full border border-accent/30 animate-pulse" />
                <div className="absolute inset-8 rounded-full border border-accent/20" />
                <div className="absolute inset-16 rounded-full border border-accent/10" />
                
                {/* Center fingerprint */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-40 h-40 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center border border-white/20 pulse-glow">
                    <Fingerprint className="w-20 h-20 text-accent" />
                  </div>
                </div>

                {/* Floating elements */}
                <div className="absolute top-4 right-4 p-3 rounded-xl bg-white/10 backdrop-blur border border-white/20 float-animation" style={{ animationDelay: '0s' }}>
                  <Lock className="h-6 w-6 text-accent" />
                </div>
                <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-white/10 backdrop-blur border border-white/20 float-animation" style={{ animationDelay: '2s' }}>
                  <Vote className="h-6 w-6 text-cta" />
                </div>
                <div className="absolute top-1/2 -left-4 p-3 rounded-xl bg-white/10 backdrop-blur border border-white/20 float-animation" style={{ animationDelay: '4s' }}>
                  <CheckCircle2 className="h-6 w-6 text-success" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 120L60 105C120 90 240 60 360 45C480 30 600 30 720 37.5C840 45 960 60 1080 67.5C1200 75 1320 75 1380 75L1440 75V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z"
              fill="hsl(var(--background))"
            />
          </svg>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 border-b border-border">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="font-display text-3xl md:text-4xl font-bold text-accent">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-28">
        <div className="container">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">
              Security Meets Simplicity
            </h2>
            <p className="text-lg text-muted-foreground">
              Our platform combines military-grade security with an intuitive interface, 
              making secure voting accessible to everyone.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="group relative p-6 rounded-2xl border border-border bg-card hover:border-accent/50 hover:shadow-lg transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                  <feature.icon className="h-6 w-6 text-accent" />
                </div>
                <h3 className="font-display text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">
              Vote in 3 Simple Steps
            </h2>
            <p className="text-lg text-muted-foreground">
              We've made voting as easy as unlocking your phone.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              {
                step: '01',
                title: 'Register & Verify',
                description: 'Create your account and complete identity verification with your government ID.',
                icon: Users,
              },
              {
                step: '02',
                title: 'Enroll Biometrics',
                description: 'Set up fingerprint or face recognition for secure, passwordless authentication.',
                icon: Fingerprint,
              },
              {
                step: '03',
                title: 'Cast Your Vote',
                description: 'Authenticate with your biometrics and cast your encrypted vote in seconds.',
                icon: Vote,
              },
            ].map((item, index) => (
              <div key={item.step} className="relative text-center">
                {index < 2 && (
                  <div className="hidden md:block absolute top-12 left-1/2 w-full h-0.5 bg-border" />
                )}
                <div className="relative">
                  <div className="w-24 h-24 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-6">
                    <item.icon className="h-10 w-10" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-accent text-accent-foreground text-sm font-bold flex items-center justify-center">
                    {item.step}
                  </div>
                </div>
                <h3 className="font-display text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-28">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl hero-gradient p-8 md:p-16 text-center">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDF6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
            
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">
                Ready to Make Your Voice Heard?
              </h2>
              <p className="text-lg text-white/80 mb-8">
                Join thousands of voters who trust SecureVote for secure, accessible elections.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button 
                  size="lg" 
                  className="bg-cta hover:bg-cta/90 text-cta-foreground shadow-cta"
                  asChild
                >
                  <Link to="/register">
                    Get Started Now
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-white/30 bg-white/5 hover:bg-white/10 text-white"
                  asChild
                >
                  <Link to="/elections">View Active Elections</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}

import { useState, useEffect } from 'react';
import { Fingerprint, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isPlatformAuthenticatorAvailable } from '@/lib/webauthn';

interface FingerprintScannerProps {
  onScan: () => Promise<boolean>;
  isScanning?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function FingerprintScanner({
  onScan,
  isScanning = false,
  size = 'md',
  className,
}: FingerprintScannerProps) {
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    isPlatformAuthenticatorAvailable().then(setIsAvailable);
  }, []);

  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-24 h-24',
    lg: 'w-32 h-32',
  };

  const iconSizes = {
    sm: 32,
    md: 48,
    lg: 64,
  };

  const handleClick = async () => {
    if (status === 'scanning' || !isAvailable) return;
    
    setStatus('scanning');
    try {
      const success = await onScan();
      setStatus(success ? 'success' : 'error');
      setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2000);
    }
  };

  if (!isAvailable) {
    return (
      <div className={cn('flex flex-col items-center gap-3', className)}>
        <div className={cn(
          sizeClasses[size],
          'rounded-full bg-muted flex items-center justify-center'
        )}>
          <Fingerprint size={iconSizes[size]} className="text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground text-center">
          Biometric authentication not available on this device
        </p>
      </div>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={status === 'scanning' || isScanning}
      className={cn(
        'group relative flex flex-col items-center gap-3 focus:outline-none',
        className
      )}
    >
      <div
        className={cn(
          sizeClasses[size],
          'rounded-full flex items-center justify-center transition-all duration-300',
          'border-2',
          status === 'idle' && 'bg-primary/5 border-primary/20 hover:bg-primary/10 hover:border-primary/40 cursor-pointer',
          status === 'scanning' && 'bg-accent/10 border-accent animate-pulse cursor-wait',
          status === 'success' && 'bg-success/10 border-success',
          status === 'error' && 'bg-destructive/10 border-destructive'
        )}
      >
        {status === 'idle' && (
          <Fingerprint
            size={iconSizes[size]}
            className="text-primary transition-transform group-hover:scale-110"
          />
        )}
        {status === 'scanning' && (
          <div className="relative">
            <Fingerprint size={iconSizes[size]} className="text-accent" />
            <div className="absolute inset-0 overflow-hidden">
              <div className="h-full w-full animate-fingerprint-scan bg-gradient-to-b from-transparent via-accent/50 to-transparent" />
            </div>
          </div>
        )}
        {status === 'success' && (
          <CheckCircle2 size={iconSizes[size]} className="text-success" />
        )}
        {status === 'error' && (
          <XCircle size={iconSizes[size]} className="text-destructive" />
        )}
      </div>
      
      <span className={cn(
        'text-sm font-medium transition-colors',
        status === 'idle' && 'text-foreground',
        status === 'scanning' && 'text-accent',
        status === 'success' && 'text-success',
        status === 'error' && 'text-destructive'
      )}>
        {status === 'idle' && 'Tap to Scan'}
        {status === 'scanning' && 'Scanning...'}
        {status === 'success' && 'Verified!'}
        {status === 'error' && 'Try Again'}
      </span>
    </button>
  );
}

export function FingerprintLoader({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Loader2 className="h-4 w-4 animate-spin text-accent" />
      <span className="text-sm text-muted-foreground">Verifying biometrics...</span>
    </div>
  );
}

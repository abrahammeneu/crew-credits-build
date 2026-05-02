import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
      <p className="text-7xl font-bold text-primary mb-4">404</p>
      <h1 className="text-2xl font-semibold mb-2">Page Not Found</h1>
      <p className="text-muted-foreground mb-8">This frame doesn't exist in the archive.</p>
      <Link href="/" className="text-primary underline underline-offset-4 hover:opacity-80">
        Return home
      </Link>
    </div>
  );
}

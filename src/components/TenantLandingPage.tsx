"use client";

import { useTenant } from '@/context/tenant-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  GraduationCap, 
  Shield, 
  Award, 
  Users, 
  CheckCircle, 
  ArrowRight,
  Building2,
  Globe,
  Phone,
  Mail
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export function TenantLandingPage() {
  const { tenant, branding, loading, subdomain } = useTenant();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading {branding.name}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-white border border-slate-200 shadow-sm">
                {branding.logoUrl && branding.logoUrl !== '/images/default-logo.png' ? (
                  <Image
                    src={branding.logoUrl}
                    alt={branding.name}
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                ) : (
                  <Building2 className="h-6 w-6 text-primary" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{branding.name}</h1>
                <p className="text-sm text-slate-600">Quality Management System</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/sign-in">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button size="sm" style={{ backgroundColor: branding.primaryColor }}>
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="mb-8">
            <Badge 
              variant="secondary" 
              className="mb-4"
              style={{ backgroundColor: branding.secondaryColor, color: 'white' }}
            >
              {tenant?.type || 'Organization'}
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              Welcome to{' '}
              <span style={{ color: branding.primaryColor }}>
                {branding.name}
              </span>
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-8">
              {branding.tagline}
            </p>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto mb-12">
              {branding.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up">
              <Button 
                size="lg" 
                className="text-lg px-8 py-4"
                style={{ backgroundColor: branding.primaryColor }}
              >
                Start Your Journey
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg" className="text-lg px-8 py-4">
                Access Your Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Comprehensive quality management solutions designed for educational excellence
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle>ISO Certification</CardTitle>
                <CardDescription>
                  Achieve and maintain ISO certifications with our comprehensive management systems
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center mb-4">
                  <Award className="h-6 w-6 text-green-600" />
                </div>
                <CardTitle>Quality Assurance</CardTitle>
                <CardDescription>
                  Robust quality assurance frameworks to enhance operational efficiency
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle>Team Collaboration</CardTitle>
                <CardDescription>
                  Streamlined collaboration tools for audit teams and management
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center mb-4">
                  <GraduationCap className="h-6 w-6 text-orange-600" />
                </div>
                <CardTitle>Educational Excellence</CardTitle>
                <CardDescription>
                  Specialized solutions for educational institutions and training centers
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center mb-4">
                  <CheckCircle className="h-6 w-6 text-red-600" />
                </div>
                <CardTitle>Compliance Management</CardTitle>
                <CardDescription>
                  Stay compliant with regulatory requirements and industry standards
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-teal-100 flex items-center justify-center mb-4">
                  <Globe className="h-6 w-6 text-teal-600" />
                </div>
                <CardTitle>Global Standards</CardTitle>
                <CardDescription>
                  Implement international best practices and global quality standards
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Transform Your Quality Management?
          </h2>
          <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
            Join {branding.name} and take the first step towards excellence in quality management and ISO certification.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up">
              <Button 
                size="lg" 
                className="text-lg px-8 py-4"
                style={{ backgroundColor: branding.primaryColor }}
              >
                Get Started Today
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg" className="text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-slate-900">
                Sign In to Your Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="h-8 w-8 flex items-center justify-center rounded bg-white">
                  {branding.logoUrl && branding.logoUrl !== '/images/default-logo.png' ? (
                    <Image
                      src={branding.logoUrl}
                      alt={branding.name}
                      width={24}
                      height={24}
                      className="object-contain"
                    />
                  ) : (
                    <Building2 className="h-5 w-5 text-slate-900" />
                  )}
                </div>
                <span className="font-bold text-lg">{branding.name}</span>
              </div>
              <p className="text-slate-400">
                {branding.description}
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/sign-in" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link href="/sign-up" className="hover:text-white transition-colors">Sign Up</Link></li>
                <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Services</h3>
              <ul className="space-y-2 text-slate-400">
                <li>ISO Certification</li>
                <li>Quality Management</li>
                <li>Audit Services</li>
                <li>Training Programs</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Contact Info</h3>
              <div className="space-y-2 text-slate-400">
                {tenant?.email && (
                  <div className="flex items-center space-x-2">
                    <Mail className="h-4 w-4" />
                    <span>{tenant.email}</span>
                  </div>
                )}
                {tenant?.phone && (
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4" />
                    <span>{tenant.phone}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  <Globe className="h-4 w-4" />
                  <span>{subdomain}.dualdimension.org</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-400">
            <p>&copy; 2024 {branding.name}. All rights reserved. Powered by Dual Dimension Consulting.</p>
          </div>
        </div>
      </footer>
    </div>
  );
} 
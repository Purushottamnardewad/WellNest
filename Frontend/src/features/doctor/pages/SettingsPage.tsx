import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getDoctorProfile, updateDoctorProfile } from '@/utils/api';
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';

const SettingsPage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      const data = await getDoctorProfile();
      setProfile(data);
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await updateDoctorProfile(profile);
    setIsSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background p-6">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <span className="text-muted-foreground font-semibold text-xl">N/A</span>
        </div>
        <h2 className="text-2xl font-bold text-foreground">Profile Not Available</h2>
        <p className="text-muted-foreground text-center mt-2 max-w-md">
          Your profile data could not be loaded because the server endpoint is not implemented yet.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="max-w-2xl mx-auto bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>
              Manage your personal and contact information.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleUpdate} className="space-y-4">

              {/* PROFILE HEADER */}
              <div className="flex items-center space-x-4">

                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-3xl font-semibold">
                  {user?.avatar}
                </div>

                <div>
                  <h3 className="text-xl font-bold">{profile?.name || 'Doctor'}</h3>
                  <p className="text-muted-foreground">{profile?.specialty || 'Specialty N/A'}</p>
                </div>

              </div>

              {/* FORM FIELDS */}
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={profile?.name || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={profile?.email || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, email: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={profile?.phone || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, phone: e.target.value })
                  }
                />
              </div>

              {/* ACTION */}
              <div className="flex justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  )}
                  Save Changes
                </Button>
              </div>

            </form>
          </CardContent>

        </Card>

      </div>
    </>
  );
};

export default SettingsPage;
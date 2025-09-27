import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { Stethoscope } from 'lucide-react';
import { motion } from 'framer-motion';

const LoginPage = () => {
  const { login } = useAuth();

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <Stethoscope className="w-12 h-12 mx-auto text-teal-600 mb-2" />
            <CardTitle className="text-2xl">WellNest Portal</CardTitle>
            <CardDescription>Select your role to sign in</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full" onClick={() => login('doctor')}>Login as Doctor</Button>
            <Button className="w-full" variant="outline" onClick={() => login('patient')}>Login as Patient</Button>
            <Button className="w-full" variant="outline" onClick={() => login('moderator')}>Login as Moderator</Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default LoginPage;
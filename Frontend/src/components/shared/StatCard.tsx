import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { LucideProps } from 'lucide-react';
import { Calendar, Users, CheckCircle, IndianRupee } from 'lucide-react';
import React from 'react';
import { motion } from 'framer-motion';

const iconMap: { [key: string]: React.ComponentType<LucideProps> } = {
  Calendar,
  Users,
  CheckCircle,
  IndianRupee,
};

const colorMap: { [key: string]: string } = {
    Calendar: 'bg-blue-100 text-blue-600',
    Users: 'bg-orange-100 text-orange-600',
    CheckCircle: 'bg-green-100 text-green-600',
    IndianRupee: 'bg-purple-100 text-purple-600',
}

interface StatCardProps {
  title: string;
  value: string;
  iconName: keyof typeof iconMap;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, iconName }) => {
  const Icon = iconMap[iconName];
  const colors = colorMap[iconName];

  return (
    <motion.div whileHover={{ y: -5, scale: 1.02 }} transition={{ duration: 0.2 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors}`}>
                {Icon && <Icon className="w-5 h-5" />}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{value}</div>
          </CardContent>
        </Card>
    </motion.div>
  );
};

export default StatCard;


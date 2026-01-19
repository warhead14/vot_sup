'use client';

import { useState, useEffect } from 'react';
import { Branch } from '@/types';

interface BranchSelectorProps {
  selectedBranch: Branch | null;
  onSelect: (branch: Branch) => void;
}

export default function BranchSelector({ selectedBranch, onSelect }: BranchSelectorProps) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/branches')
      .then(res => res.json())
      .then(data => {
        setBranches(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching branches:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="text-gray-500">Загрузка...</div>;
  }

  // Маппинг для отображения названий и периодов
  const getBranchDisplayInfo = (branch: Branch) => {
    if (branch.id === 1) {
      return {
        name: 'Зимний прокат',
        period: 'Ноябрь – Апрель'
      };
    } else if (branch.id === 2) {
      return {
        name: 'Летний прокат',
        period: 'Июнь - Август'
      };
    }
    return {
      name: branch.name,
      period: branch.address
    };
  };

  return (
    <div className="space-y-2">
      {branches.map(branch => {
        const displayInfo = getBranchDisplayInfo(branch);
        return (
          <button
            key={branch.id}
            onClick={() => onSelect(branch)}
            className={`w-full text-left p-4 border-2 rounded-lg transition-colors ${
              selectedBranch?.id === branch.id
                ? 'border-primary-600 bg-primary-50'
                : 'border-gray-200 hover:border-primary-300'
            }`}
          >
            <div className="font-semibold text-gray-900">{displayInfo.name}</div>
            <div className="text-sm text-gray-600 mt-1">{displayInfo.period}</div>
            <div className="text-xs text-gray-500 mt-1">{branch.workingHours}</div>
          </button>
        );
      })}
    </div>
  );
}

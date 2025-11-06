'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { WorkflowProgress } from '@/components/ui/workflow-progress';
import { useWorkflow, GiftCardDesign } from '@/contexts/gift-card-workflow-context';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const workflowSteps = ['Category', 'Design', 'Information', 'Payment'];

const predefinedAmounts = [25, 50, 75, 100, 150, 200];

interface InventoryItem {
  id: string;
  name: string;
  description: string;
  image_url: string;
  theme: string;
  category_id: string;
  sort_order: number;
  category: {
    id: string;
    name: string;
  };
}

export default function GiftCardDesignPage() {
  const { state, dispatch } = useWorkflow();
  const router = useRouter();
  const [organizationName, setOrganizationName] = useState<string>('');
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>(state.giftCardDesign?.inventoryId || '');
  const [amount, setAmount] = useState<number>(state.giftCardDesign?.amount || 0);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [message, setMessage] = useState<string>(state.giftCardDesign?.message || '');
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Redirect if no category selected
  useEffect(() => {
    if (!state.selectedCategory) {
      router.push('/gift-card/categories');
    }
  }, [state.selectedCategory, router]);

  // Fetch inventory items
  useEffect(() => {
    const fetchInventoryItems = async () => {
      if (!state.selectedCategory) return;
      
      try {
        setLoading(true);
        const response = await fetch(`/api/gift-card-inventory?categoryId=${state.selectedCategory.id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch inventory items');
        }
        const result = await response.json();
        setInventoryItems(result.data || []);
      } catch (error) {
        console.error('Error fetching inventory items:', error);
        setInventoryItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInventoryItems();
  }, [state.selectedCategory]);

  // Auto-select the first design template by default once inventory loads
  useEffect(() => {
    // If a design is already selected (from context or user action), do nothing
    if (selectedInventoryId) return;
    // Select the first available item by default
    if (inventoryItems.length > 0) {
      setSelectedInventoryId(inventoryItems[0].id);
    }
  }, [inventoryItems, selectedInventoryId]);

  // Fetch organization name
  useEffect(() => {
    const fetchOrg = async () => {
      try {
        const res = await fetch('/api/organization');
        const data = await res.json();
        if (data?.success && data?.data?.name) {
          setOrganizationName(data.data.name);
        }
      } catch (e) {
        console.error('Error fetching organization:', e);
      }
    };
    fetchOrg();
  }, []);

  // Don't render if redirecting
  if (!state.selectedCategory) {
    return null;
  }

  const handleAmountSelect = (selectedAmount: number) => {
    setAmount(selectedAmount);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      setAmount(numValue);
    }
  };

  const handleNext = () => {
    if (!selectedInventoryId || amount <= 0) {
      return;
    }

    const selectedItem = inventoryItems.find(item => item.id === selectedInventoryId);
    if (!selectedItem) return;

    const design: GiftCardDesign = {
      template: selectedItem.theme,
      amount,
      message: message.trim(),
      inventoryId: selectedInventoryId,
      name: selectedItem.name,
      image_url: selectedItem.image_url,
      theme: selectedItem.theme,
      category_id: selectedItem.category_id
    };

    dispatch({ type: 'SET_GIFT_CARD_DESIGN', payload: design });
    dispatch({ type: 'SET_STEP', payload: 3 });
    router.push('/gift-card/information');
  };

  const handleBack = () => {
    dispatch({ type: 'SET_STEP', payload: 1 });
    router.push('/gift-card/categories');
  };

  const isValid = selectedInventoryId && amount > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {organizationName || 'Gift Card Service'}
          </h1>
          <p className="text-gray-600">Gift Card Purchase</p>
        </div>

        {/* Workflow Progress */}
        <WorkflowProgress currentStep={state.currentStep} steps={workflowSteps} />

        {/* Navigation */}
        <div className="flex justify-between items-center mb-8">
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Categories
          </Button>
          <div className="text-sm text-gray-600">
            Step 2 of 4
          </div>
        </div>

        {/* Selected Category */}
        <div className="mb-8 p-4 bg-white rounded-lg shadow-sm border">
          <p className="text-sm text-gray-600">Selected Category:</p>
          <p className="font-semibold text-gray-900">{state.selectedCategory.name}</p>
        </div>

        {/* Design Selection */}
        <div className="space-y-8">
          {/* Template Selection */}
          <div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Choose Design Template
            </h2>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="text-gray-500">Loading designs...</div>
              </div>
            ) : inventoryItems.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No designs available for this category.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inventoryItems.map((item) => (
                  <Card
                    key={item.id}
                    className={`cursor-pointer transition-all hover:shadow-md w-fit ${
                      selectedInventoryId === item.id
                        ? 'ring-2 ring-blue-500 bg-blue-50'
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => setSelectedInventoryId(item.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{item.name}</h3>
                        {selectedInventoryId === item.id && (
                          <Check className="w-5 h-5 text-blue-600" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{item.description}</p>
                      <div className="h-32 w-fit mx-auto bg-gray-200 rounded-md flex items-center justify-center overflow-hidden">
                        {item.image_url ? (
                          <Image 
                            src={item.image_url} 
                            alt={item.name}
                            width={128}
                            height={128}
                            className="h-full w-auto object-contain"
                          />
                        ) : (
                          <span className="text-gray-500 text-sm">Design Preview</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Amount Selection */}
          <div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Select Amount
            </h2>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-4">
              {predefinedAmounts.map((presetAmount) => (
                <Button
                  key={presetAmount}
                  variant={amount === presetAmount ? "default" : "outline"}
                  onClick={() => handleAmountSelect(presetAmount)}
                  className="h-12"
                >
                  ${presetAmount}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="custom-amount" className="text-sm font-medium">
                Custom Amount:
              </Label>
              <div className="flex items-center">
                <span className="text-gray-500 mr-1">$</span>
                <Input
                  id="custom-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Enter amount"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  className="w-32"
                />
              </div>
            </div>
          </div>

          {/* Personal Message */}
          <div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Personal Message (Optional)
            </h2>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a personal message to your gift card..."
              className="w-full p-3 border border-gray-300 rounded-md resize-none h-24 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              maxLength={200}
            />
            <p className="text-sm text-gray-500 mt-1">
              {message.length}/200 characters
            </p>
          </div>

          {/* Continue Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleNext}
              disabled={!isValid}
              className="flex items-center gap-2 px-8"
            >
              Continue to Information
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

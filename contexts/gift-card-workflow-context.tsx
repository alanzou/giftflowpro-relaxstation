'use client';

import React, { createContext, useContext, useReducer, ReactNode } from 'react';

// Types for the workflow
export interface Category {
  id: string;
  name: string;
  category_image: string;
  sort_order: number;
  inventory_count: number;
  created_at: string;
  updated_at: string;
}

export interface GiftCardDesign {
  id?: string;
  name?: string;
  image_url?: string;
  theme?: string;
  category_id?: string;
  template: string;
  amount: number;
  message?: string;
  inventoryId?: string;
}

export interface RecipientInfo {
  name: string;
  email: string;
  phone?: string;
  message?: string;
  deliveryDate?: string;
  deliveryMethods?: ('email' | 'sms')[];
}

export interface SenderInfo {
  name: string;
  email: string;
  phone?: string;
  sendCopy?: boolean;
}

export interface PaymentInfo {
  amount?: number;
  paymentMethod?: string;
  cardNumber?: string;
  expiryDate?: string;
  cvv?: string;
  cardholderName?: string;
  billingAddress?: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
}

export interface WorkflowState {
  currentStep: number;
  selectedCategory: Category | null;
  selectedDesign: GiftCardDesign | null;
  giftCardDesign: GiftCardDesign | null;
  recipientInfo: RecipientInfo | null;
  senderInfo: SenderInfo | null;
  paymentInfo: PaymentInfo | null;
  isComplete: boolean;
}

// Action types
type WorkflowAction =
  | { type: 'SET_STEP'; payload: number }
  | { type: 'SET_CATEGORY'; payload: Category }
  | { type: 'SET_DESIGN'; payload: GiftCardDesign }
  | { type: 'SET_GIFT_CARD_DESIGN'; payload: GiftCardDesign }
  | { type: 'SET_RECIPIENT_INFO'; payload: RecipientInfo }
  | { type: 'SET_SENDER_INFO'; payload: SenderInfo }
  | { type: 'SET_PAYMENT_INFO'; payload: PaymentInfo }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'RESET_WORKFLOW' }
  | { type: 'COMPLETE_WORKFLOW' };

// Initial state
const initialState: WorkflowState = {
  currentStep: 1,
  selectedCategory: null,
  selectedDesign: null,
  giftCardDesign: null,
  recipientInfo: null,
  senderInfo: null,
  paymentInfo: null,
  isComplete: false,
};

// Reducer
function workflowReducer(state: WorkflowState, action: WorkflowAction): WorkflowState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, currentStep: action.payload };
    case 'SET_CATEGORY':
      return { ...state, selectedCategory: action.payload };
    case 'SET_DESIGN':
      return { ...state, selectedDesign: action.payload };
    case 'SET_GIFT_CARD_DESIGN':
      return { ...state, giftCardDesign: action.payload };
    case 'SET_RECIPIENT_INFO':
      return { ...state, recipientInfo: action.payload };
    case 'SET_SENDER_INFO':
      return { ...state, senderInfo: action.payload };
    case 'SET_PAYMENT_INFO':
      return { ...state, paymentInfo: action.payload };
    case 'NEXT_STEP':
      return { ...state, currentStep: Math.min(state.currentStep + 1, 4) };
    case 'PREV_STEP':
      return { ...state, currentStep: Math.max(state.currentStep - 1, 1) };
    case 'RESET_WORKFLOW':
      return initialState;
    case 'COMPLETE_WORKFLOW':
      return { ...state, isComplete: true };
    default:
      return state;
  }
}

// Context
interface WorkflowContextType {
  state: WorkflowState;
  dispatch: React.Dispatch<WorkflowAction>;
  canProceedToStep: (step: number) => boolean;
}

const WorkflowContext = createContext<WorkflowContextType | undefined>(undefined);

// Provider component
interface WorkflowProviderProps {
  children: ReactNode;
}

export function WorkflowProvider({ children }: WorkflowProviderProps) {
  const [state, dispatch] = useReducer(workflowReducer, initialState);

  const canProceedToStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return true;
      case 2:
        return state.selectedCategory !== null;
      case 3:
        return state.selectedCategory !== null && state.selectedDesign !== null;
      case 4:
        return (
          state.selectedCategory !== null &&
          state.selectedDesign !== null &&
          state.recipientInfo !== null &&
          state.senderInfo !== null
        );
      default:
        return false;
    }
  };

  return (
    <WorkflowContext.Provider value={{ state, dispatch, canProceedToStep }}>
      {children}
    </WorkflowContext.Provider>
  );
}

// Hook to use the workflow context
export function useWorkflow() {
  const context = useContext(WorkflowContext);
  if (context === undefined) {
    throw new Error('useWorkflow must be used within a WorkflowProvider');
  }
  return context;
}
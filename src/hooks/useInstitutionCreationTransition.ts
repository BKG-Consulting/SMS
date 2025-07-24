import { useRouter } from "next/navigation";
import { useState } from "react";

interface TransitionState {
  stage: 'idle' | 'success' | 'preparing' | 'transitioning' | 'complete';
  progress: number;
  message: string;
}

export const useInstitutionCreationTransition = () => {
  const router = useRouter();
  const [transition, setTransition] = useState<TransitionState>({
    stage: 'idle',
    progress: 0,
    message: ''
  });

  const executeTransition = async (institutionData?: any) => {
    // Stage 1: Success celebration (800ms)
    setTransition({
      stage: 'success',
      progress: 25,
      message: '🎉 Institution created successfully!'
    });

    await new Promise(resolve => setTimeout(resolve, 800));

    // Stage 2: Preparing data (600ms)
    setTransition({
      stage: 'preparing', 
      progress: 50,
      message: 'Preparing your dashboard...'
    });

    await new Promise(resolve => setTimeout(resolve, 600));

    // Stage 3: Transition animation (400ms)
    setTransition({
      stage: 'transitioning',
      progress: 75,
      message: 'Loading institutions...'
    });

    await new Promise(resolve => setTimeout(resolve, 400));

    // Stage 4: Complete and navigate (200ms)
    setTransition({
      stage: 'complete',
      progress: 100,
      message: 'Ready!'
    });

    await new Promise(resolve => setTimeout(resolve, 200));

    // Navigate with smooth transition and pass institution name
    const institutionName = institutionData?.tenant?.name || institutionData?.name || 'New Institution';
    const queryParams = new URLSearchParams({
      created: 'true',
      name: institutionName
    });
    
    router.push(`/tables?${queryParams.toString()}`);
  };

  const resetTransition = () => {
    setTransition({
      stage: 'idle',
      progress: 0,
      message: ''
    });
  };

  return {
    transition,
    executeTransition,
    resetTransition,
    isTransitioning: transition.stage !== 'idle'
  };
};

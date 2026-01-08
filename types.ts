
export interface WorkflowStep {
  title: string;
  description: string;
  details: string[];
}

export interface ColorMarkup {
  type: 'SHADOW' | 'MID' | 'HIGHLIGHT';
  x: number;
  y: number;
  rgb: string;
}

export interface LightingElement {
  type: 'subject' | 'camera' | 'light' | 'softbox' | 'bounce_white' | 'bounce_black';
  x: number;
  y: number;
  label: string;
}

export interface FollowUpInteraction {
  question: string;
  answer: string;
}

export interface ImageAnalysis {
  photography: WorkflowStep;
  lightingSetup: LightingElement[];
  captureOne: WorkflowStep;
  photoshop: WorkflowStep;
  socialMedia: {
    caption: string;
    hashtags: string[];
    cropAdvice: string;
    clientBlurb: string;
    bestTimeToPost: string;
  };
}

export enum AppStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  ANALYZING = 'ANALYZING',
  READY = 'READY',
  ERROR = 'ERROR'
}

export interface IPlanFeature {
  id: number;
  planId: number;
  featureId: number;
  value: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IPlanFeatureDisplay extends IPlanFeature {
  planName: string;
  featureName: string;
  featureSlug: string;
}

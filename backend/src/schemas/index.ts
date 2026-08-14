import { z } from "zod";

export const nearbyStopsQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(100).max(10000).default(1000),
});

export const tripPlanBodySchema = z.object({
  originStopId: z.number().int().positive(),
  destinationStopId: z.number().int().positive(),
});

export const routeIdParamSchema = z.object({
  routeId: z.coerce.number().int().positive(),
});

export const searchQuerySchema = z.object({
  q: z.string().min(1).max(100),
});

export const purchasePassBodySchema = z.object({
  passType: z.enum(["daily", "weekly", "monthly"]),
});

export const feedbackBodySchema = z.object({
  category: z.string().min(2).max(100),
  routeId: z.number().int().positive().optional(),
  stopId: z.number().int().positive().optional(),
  description: z.string().min(5).max(1000),
  photoUrl: z.string().url().max(500).optional().nullable(),
});

export const alertQuerySchema = z.object({
  routeId: z.coerce.number().int().positive().optional(),
  stopId: z.coerce.number().int().positive().optional(),
  active: z.coerce.boolean().optional(),
});

export type NearbyStopsQuery = z.infer<typeof nearbyStopsQuerySchema>;
export type TripPlanBody = z.infer<typeof tripPlanBodySchema>;
export type PurchasePassBody = z.infer<typeof purchasePassBodySchema>;
export type FeedbackBody = z.infer<typeof feedbackBodySchema>;
export type AlertQuery = z.infer<typeof alertQuerySchema>;


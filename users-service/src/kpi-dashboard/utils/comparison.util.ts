export interface MetricResponse {
  tenantId: string;
  from: string;
  to: string;
  [key: string]: any;
}

export interface ComparisonResult<T extends MetricResponse> {
  current: T;
  previous: T;
  comparison: {
    change: number;
    percentageChange: number;
    trend: "up" | "down" | "stable";
  };
}

type MetricFunction<T extends MetricResponse> = (
  tenantId: string,
  ...args: any[]
) => Promise<T>;

type MetricFunctionWithLocation<T extends MetricResponse> = (
  tenantId: string,
  locationId: string,
  ...args: any[]
) => Promise<T>;

export class ComparisonUtil {
  private static readonly MS_PER_DAY = 1000 * 60 * 60 * 24;

  /**
   * Calculate previous period based on date range duration
   */
  static calculateCustomPreviousPeriod(from: string, to: string) {
    const fromDate = new Date(from);
    const toDate = new Date(to);
    const duration = Math.ceil(
      (toDate.getTime() - fromDate.getTime()) / this.MS_PER_DAY
    );

    const previousFrom = new Date(fromDate);
    previousFrom.setUTCDate(previousFrom.getUTCDate() - duration - 1);

    const previousTo = new Date(toDate);
    previousTo.setUTCDate(previousTo.getUTCDate() - duration - 1);

    return {
      from,
      to,
      previousFrom: previousFrom.toISOString().split("T")[0],
      previousTo: previousTo.toISOString().split("T")[0],
    };
  }

  /**
   * Compare metric without locationId
   */
  static async compareMetric<T extends MetricResponse>(
    currentMethodFn: MetricFunction<T>,
    tenantId: string,
    valueExtractor: (response: T) => number,
    options: {
      from: string;
      to: string;
      previousFrom?: string;
      previousTo?: string;
    }
  ): Promise<ComparisonResult<T>>;

  /**
   * Compare metric with locationId
   */
  static async compareMetric<T extends MetricResponse>(
    currentMethodFn: MetricFunctionWithLocation<T>,
    tenantId: string,
    locationId: string,
    valueExtractor: (response: T) => number,
    options: {
      from: string;
      to: string;
      previousFrom?: string;
      previousTo?: string;
    }
  ): Promise<ComparisonResult<T>>;

  /**
   * Implementation
   */
  static async compareMetric<T extends MetricResponse>(
    currentMethodFn: any,
    tenantId: string,
    locationIdOrValueExtractor: string | ((response: T) => number),
    valueExtractorOrOptions:
      | ((response: T) => number)
      | {
          from: string;
          to: string;
          previousFrom?: string;
          previousTo?: string;
        },
    options?: {
      from: string;
      to: string;
      previousFrom?: string;
      previousTo?: string;
    }
  ): Promise<ComparisonResult<T>> {
    // Parse overload parameters
    const hasLocationId = typeof locationIdOrValueExtractor === "string";
    const locationId = hasLocationId ? locationIdOrValueExtractor : undefined;
    const valueExtractor = hasLocationId
      ? (valueExtractorOrOptions as (response: T) => number)
      : (locationIdOrValueExtractor as (response: T) => number);
    const finalOptions = hasLocationId
      ? options!
      : (valueExtractorOrOptions as {
          from: string;
          to: string;
          previousFrom?: string;
          previousTo?: string;
        });

    // Validate parameters
    if (!finalOptions?.from || !finalOptions?.to) {
      throw new Error("Both 'from' and 'to' parameters must be provided");
    }

    // Determine comparison periods: use explicit previousFrom/previousTo if provided
    const hasExplicitPrevious =
      !!(finalOptions as any).previousFrom &&
      !!(finalOptions as any).previousTo;
    const from = finalOptions.from;
    const to = finalOptions.to;
    const { previousFrom, previousTo } = hasExplicitPrevious
      ? {
          previousFrom: (finalOptions as any).previousFrom,
          previousTo: (finalOptions as any).previousTo,
        }
      : this.calculateCustomPreviousPeriod(finalOptions.from, finalOptions.to);

    // Execute parallel requests for better performance
    const [current, previous] = await Promise.all([
      this.executeMethod<T>(currentMethodFn, tenantId, locationId, from, to),
      this.executeMethod<T>(
        currentMethodFn,
        tenantId,
        locationId,
        previousFrom,
        previousTo
      ),
    ]);

    return this.buildComparisonResult<T>(current, previous, valueExtractor);
  }

  /**
   * Execute method with or without locationId
   */
  private static async executeMethod<T extends MetricResponse>(
    methodFn: any,
    tenantId: string,
    locationId: string | undefined,
    from: string,
    to: string
  ): Promise<T> {
    return locationId
      ? await methodFn(tenantId, locationId, from, to)
      : await methodFn(tenantId, from, to);
  }

  /**
   * Build comparison result with optimized calculations
   */
  private static buildComparisonResult<T extends MetricResponse>(
    current: T,
    previous: T,
    valueExtractor: (response: T) => number
  ): ComparisonResult<T> {
    const currentValue = valueExtractor(current);
    const previousValue = valueExtractor(previous);

    const change = currentValue - previousValue;

    // Optimized percentage calculation
    let percentageChange: number;
    if (previousValue === 0) {
      percentageChange = currentValue > 0 ? 100 : 0;
    } else {
      percentageChange = Math.round((change / previousValue) * 10000) / 100; // More precise rounding
    }

    // Determine trend
    const trend: "up" | "down" | "stable" =
      change > 0 ? "up" : change < 0 ? "down" : "stable";

    return {
      current,
      previous,
      comparison: {
        change,
        percentageChange,
        trend,
      },
    };
  }
}

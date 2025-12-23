/**
 * Model Types - OpenAI Compatible
 */

/**
 * Model object returned by /v1/models
 */
export interface Model {
    id: string;
    object: 'model';
    created: number;
    owned_by: string;
}

/**
 * List models response
 */
export interface ModelsResponse {
    object: 'list';
    data: Model[];
}

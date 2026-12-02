import { runServerlessEndpoint } from './_handler.js';

export default async function handler(req, res) {
    return runServerlessEndpoint(req, res, '/api/profile');
}

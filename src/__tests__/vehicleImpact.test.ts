// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { useServicesStore } from '../store/useServicesStore';

it('persists impacts against the correct vehicle across reloads', async () => {
    useServicesStore.setState({ condition: { sedan: 90, truck: 80 } });
    useServicesStore.getState().recordImpact('sedan', 0.5);
    const saved = localStorage.getItem('open-city-services');
    expect(saved).toBeTruthy();
    useServicesStore.setState({ condition: {} });
    localStorage.setItem('open-city-services', saved!);
    await useServicesStore.persist.rehydrate();
    expect(useServicesStore.getState().condition).toEqual({ sedan: 81, truck: 80 });
});

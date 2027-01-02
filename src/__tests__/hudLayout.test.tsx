// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { HudEditor, HudWidget, useHudLayout } from '../ui/hud/HudLayout';

it('keeps widget edits isolated per preset and resets them', () => {
    const ui = render(<><HudEditor/><HudWidget name="Map">Location</HudWidget></>);
    fireEvent.click(ui.getByText('HUD off'));
    expect(ui.queryByText('Location')).toBeNull();
    fireEvent.click(ui.getByText('Visible'));
    expect(ui.getByText('Location')).toBeTruthy();
    fireEvent.click(ui.getByText('Minimal'));
    expect(useHudLayout.getState().overrides.Minimal).toBeUndefined();
    fireEvent.click(ui.getByText('HUD off'));
    expect(ui.getByText('Location')).toBeTruthy();
    fireEvent.click(ui.getByText('Reset HUD off layout'));
    expect(ui.queryByText('Location')).toBeNull();
    ui.unmount();
});

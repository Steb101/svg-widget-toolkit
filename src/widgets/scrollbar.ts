// importing local code, code we have written
import { IdleUpWidgetState, PressedWidgetState, DragWindowState } from "../core/ui";
import { Window, Widget, RoleType, EventArgs } from "../core/ui";
// importing code from SVG.js library
import { Rect, Text, G, Container } from "../core/ui";

/**
 * Vertical scroll bar with up/down buttons, a click-to-jump track, and a draggable thumb.
 */
class ScrollBar extends Widget {
    // Visual elements
    private _track: Rect;
    private _thumb: Rect;
    private _upButton: Rect;
    private _downButton: Rect;
    private _upArrow: Text;
    private _downArrow: Text;

    // Dimensions
    private _barWidth: number = 22;
    private _barHeight: number = 200;
    private _buttonSize: number = 22;
    private _thumbHeight: number = 40;

    // Position state - thumbPos is the y-offset of the thumb within the track (in px)
    private _thumbPos: number = 0;
    private _scrollStep: number = 10;   // movement per up/down click
    private _isDragging: boolean = false;
    private _dragOffsetY: number = 0;   // offset within the thumb where drag started
    private _lastDirection: string = "none";

    // theme colors
    private trackFill: string = "#ECEAFF";
    private trackStroke: string = "#D6D2FF";
    private thumbIdle: string = "#6C63FF";
    private thumbHover: string = "#817AFF";
    private thumbPressed: string = "#4E47CC";
    private buttonIdle: string = "#6C63FF";
    private buttonHover: string = "#817AFF";
    private buttonPressed: string = "#4E47CC";
    private arrowColor: string = "#FFFFFF";

    private _onScrollCallback: { (e: EventArgs): void } | null = null;

    constructor(parent: Window) {
        super(parent);
        this.width = this._barWidth;
        this.height = this._barHeight;
        this.role = RoleType.scrollbar;
        this.isDraggable = true;
        this.render();
        this.setState(new IdleUpWidgetState());
        this.selectable = false;
    }

    /* --------------------- public API --------------------- */

    /**
     * Set the height of the entire scroll bar.
     */
    set barHeight(height: number) {
        this._barHeight = Math.max(this._buttonSize * 2 + this._thumbHeight + 10, height);
        this.height = this._barHeight;
        this.rebuild();
    }

    get barHeight(): number {
        return this._barHeight;
    }

    /**
     * Get the position of the thumb (0 to maxPosition, in pixels).
     */
    get thumbPosition(): number {
        return this._thumbPos;
    }

    /**
     * Get a normalized 0-1 thumb position.
     */
    get thumbPositionNormalized(): number {
        const max = this.maxThumbPos();
        return max === 0 ? 0 : this._thumbPos / max;
    }

    /**
     * Get the last direction the thumb moved ("up", "down", or "none").
     */
    get lastDirection(): string {
        return this._lastDirection;
    }

    /**
     * Register a handler that fires when the scroll thumb moves. EventArgs.itemRef
     * contains an object with { position, direction } where position is the thumb
     * pixel position and direction is "up" or "down".
     */
    onScroll(callback: { (e: EventArgs): void }): void {
        this._onScrollCallback = callback;
    }

    /**
     * Override the track colors (useful for dark mode).
     */
    setTrackColors(fill: string, stroke: string) {
        this.trackFill = fill;
        this.trackStroke = stroke;
        if (this._track != null) {
            this._track.fill(fill).stroke({ color: stroke, width: 1 });
        }
    }

    /* --------------------- rendering --------------------- */

    render(): void {
        this._group = (this.parent as Window).window.group();
        this.outerSvg = this._group;
        this.buildElements();
    }

    private rebuild(): void {
        this._group.clear();
        this.buildElements();
    }

    private buildElements(): void {
        // up button
        this._upButton = this._group.rect(this._barWidth, this._buttonSize)
            .fill(this.buttonIdle)
            .stroke({ color: "#5A52E0", width: 1.5 })
            .radius(5);
        this._upArrow = this._group.text("\u25B2") // ▲
            .fill(this.arrowColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: 12, weight: '700' });

        // track (between buttons)
        const trackY = this._buttonSize;
        const trackH = this._barHeight - (2 * this._buttonSize);
        this._track = this._group.rect(this._barWidth, trackH)
            .fill(this.trackFill)
            .stroke({ color: this.trackStroke, width: 1 })
            .y(trackY);

        // thumb starts at top of track
        this._thumbPos = 0;
        this._thumb = this._group.rect(this._barWidth, this._thumbHeight)
            .fill(this.thumbIdle)
            .stroke({ color: "#5A52E0", width: 1.5 })
            .radius(5)
            .y(trackY + this._thumbPos);

        // down button
        this._downButton = this._group.rect(this._barWidth, this._buttonSize)
            .fill(this.buttonIdle)
            .stroke({ color: "#5A52E0", width: 1.5 })
            .radius(5)
            .y(this._barHeight - this._buttonSize);
        this._downArrow = this._group.text("\u25BC") // ▼
            .fill(this.arrowColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: 12, weight: '700' });

        this.positionArrows();

        // wire up events
        this._upButton.click((e: any) => { e.stopPropagation(); this.scrollByStep(-this._scrollStep); });
        this._upArrow.click((e: any) => { e.stopPropagation(); this.scrollByStep(-this._scrollStep); });
        this._downButton.click((e: any) => { e.stopPropagation(); this.scrollByStep(this._scrollStep); });
        this._downArrow.click((e: any) => { e.stopPropagation(); this.scrollByStep(this._scrollStep); });

        // hover effects on buttons
        const wireHover = (rect: Rect, idleColor: string, hoverColor: string) => {
            rect.mouseover(() => rect.fill(hoverColor));
            rect.mouseout(() => rect.fill(idleColor));
            rect.mousedown(() => rect.fill(this.buttonPressed));
            rect.mouseup(() => rect.fill(hoverColor));
        };
        wireHover(this._upButton, this.buttonIdle, this.buttonHover);
        wireHover(this._downButton, this.buttonIdle, this.buttonHover);

        // track click-to-jump - jump thumb to clicked position
        this._track.click((e: MouseEvent) => {
            // determine click position relative to track in svg coordinates
            const trackBox = this._track.rbox();
            const clickY = e.clientY - trackBox.y;
            // center the thumb on the click, clamped within track
            let newPos = clickY - (this._thumbHeight / 2);
            newPos = this.clamp(newPos);
            this.setThumbPosition(newPos);
        });

        // thumb drag handling - use the widget state machine
        this._thumb.mousedown((e: MouseEvent) => {
            e.preventDefault();
            this._isDragging = true;
            const thumbBox = this._thumb.rbox();
            this._dragOffsetY = e.clientY - thumbBox.y;
            this._thumb.fill(this.thumbPressed);
        });

        // hover effects on thumb
        this._thumb.mouseover(() => {
            if (!this._isDragging) this._thumb.fill(this.thumbHover);
        });
        this._thumb.mouseout(() => {
            if (!this._isDragging) this._thumb.fill(this.thumbIdle);
        });

        // listen at the document level for mousemove/up so we don't lose drag when leaving thumb
        document.addEventListener("mousemove", (e: MouseEvent) => {
            if (!this._isDragging) return;
            const trackBox = this._track.rbox();
            let newPos = (e.clientY - trackBox.y) - this._dragOffsetY;
            newPos = this.clamp(newPos);
            this.setThumbPosition(newPos);
        });
        document.addEventListener("mouseup", () => {
            if (this._isDragging) {
                this._isDragging = false;
                this._thumb.fill(this.thumbIdle);
            }
        });
    }

    private positionArrows(): void {
        // center each arrow text in its button
        const upBoxR = this._upButton.bbox();
        const upBoxA = this._upArrow.bbox();
        this._upArrow.x(+this._upButton.x() + upBoxR.width / 2 - upBoxA.width / 2);
        this._upArrow.y(+this._upButton.y() + upBoxR.height / 2 - upBoxA.height / 2);

        const dnBoxR = this._downButton.bbox();
        const dnBoxA = this._downArrow.bbox();
        this._downArrow.x(+this._downButton.x() + dnBoxR.width / 2 - dnBoxA.width / 2);
        this._downArrow.y(+this._downButton.y() + dnBoxR.height / 2 - dnBoxA.height / 2);
    }

    /* --------------------- scrolling logic --------------------- */

    private maxThumbPos(): number {
        const trackH = this._barHeight - (2 * this._buttonSize);
        return Math.max(0, trackH - this._thumbHeight);
    }

    private clamp(v: number): number {
        const max = this.maxThumbPos();
        if (v < 0) return 0;
        if (v > max) return max;
        return v;
    }

    private scrollByStep(delta: number): void {
        const newPos = this.clamp(this._thumbPos + delta);
        this.setThumbPosition(newPos);
    }

    private setThumbPosition(newPos: number): void {
        if (newPos === this._thumbPos) return;
        const direction = newPos > this._thumbPos ? "down" : "up";
        this._lastDirection = direction;
        this._thumbPos = newPos;
        // Position thumb relative to the track's actual current y (group may have been moved)
        const trackY = +this._track.y();
        this._thumb.y(trackY + this._thumbPos);
        // raise events
        const args = new EventArgs(this, null, { position: this._thumbPos, direction: direction });
        this.raise(args);
        if (this._onScrollCallback != null) {
            this._onScrollCallback(args);
        }
    }

    /* --------------------- state machine --------------------- */

    idleupState(): void {
        if (this._thumb != null && !this._isDragging) {
            this._thumb.fill(this.thumbIdle);
        }
    }
    idledownState(): void { }
    hoverState(): void { }
    pressedState(): void { }
    pressReleaseState(): void { }
    hoverPressedState(): void { }
    pressedoutState(): void { }
    moveState(): void {
        // dragging is handled directly via document listeners for smoothness
    }
    keyupState(keyEvent?: KeyboardEvent): void { }
}

export { ScrollBar };

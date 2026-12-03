// importing local code, code we have written
import { IdleUpWidgetState, PressedWidgetState } from "../core/ui";
import { Window, Widget, RoleType, EventArgs } from "../core/ui";
// importing code from SVG.js library
import { Circle, Rect, Text, G } from "../core/ui";

/**
 * RadioButton renders a vertical group of N (>=2) radio options.
 * Only one option can be selected at a time. The widget exposes:
 *   - count    : number of options to render (set during construction or via setOptions)
 *   - labels   : custom labels per option
 *   - selected : index of the currently selected option
 *   - onChange : event handler that fires on selection change with the selected index
 */
class RadioButton extends Widget {
    private _options: RadioOption[] = [];
    private _labels: string[] = [];
    private _count: number;
    private _selected: number = -1;
    private _fontSize: number = 15;
    private _spacing: number = 32;     // vertical gap between options
    private _radius: number = 10;      // circle radius

    private defaultCount: number = 3;

    // theme colors
    private uncheckedFill: string = "#FFFFFF";
    private uncheckedStroke: string = "#B7B1FF";
    private checkedStroke: string = "#5A52E0";
    private hoverStroke: string = "#6C63FF";
    private innerDotColor: string = "#6C63FF";
    private textColor: string = "#2A2A3D";

    private _onChangeCallback: { (e: EventArgs): void } | null = null;

    constructor(parent: Window, count: number = 3) {
        super(parent);
        this._count = Math.max(2, count);
        // create defaults
        for (let i = 0; i < this._count; i++) {
            this._labels.push("Option " + (i + 1));
        }
        this.role = RoleType.radiogroup;
        this.render();
        this.setState(new IdleUpWidgetState());
        this.selectable = false;
    }

    /* --------------------- public API --------------------- */

    /**
     * Set custom labels for the radio options. Length defines the number of options
     * and overrides whatever count was originally requested (must be >= 2).
     */
    set labels(values: string[]) {
        if (values.length < 2) {
            throw new Error("RadioButton requires at least 2 options.");
        }
        this._labels = values.slice();
        this._count = values.length;
        this.rebuild();
    }

    get labels(): string[] {
        return this._labels.slice();
    }

    set fontSize(size: number) {
        this._fontSize = size;
        this.rebuild();
    }

    /**
     * Index of the currently selected option, or -1 if none selected.
     */
    set selected(index: number) {
        if (index < -1 || index >= this._count) return;
        this._selected = index;
        this.refreshAll();
    }

    get selected(): number {
        return this._selected;
    }

    /**
     * Get the label of the currently selected option, or null if none selected.
     */
    get selectedLabel(): string | null {
        if (this._selected < 0) return null;
        return this._labels[this._selected];
    }

    /**
     * Override the label text color (useful for dark mode).
     */
    set labelColor(color: string) {
        this.textColor = color;
        for (const opt of this._options) {
            opt.setLabelColor(color);
        }
    }

    /**
     * Register a callback for when the selection changes. The EventArgs.itemRef
     * passed in contains an object { index, label, checked }.
     */
    onChange(callback: { (e: EventArgs): void }): void {
        this._onChangeCallback = callback;
    }

    /* --------------------- rendering --------------------- */

    render(): void {
        this._group = (this.parent as Window).window.group();
        this.outerSvg = this._group;
        this.buildOptions();
    }

    private rebuild(): void {
        // tear down existing options and rebuild from current state
        for (const opt of this._options) {
            opt.destroy();
        }
        this._options = [];
        this.buildOptions();
    }

    private buildOptions(): void {
        for (let i = 0; i < this._count; i++) {
            const opt = new RadioOption(
                this._group,
                this._labels[i],
                this._fontSize,
                this._radius,
                {
                    uncheckedFill: this.uncheckedFill,
                    uncheckedStroke: this.uncheckedStroke,
                    checkedStroke: this.checkedStroke,
                    hoverStroke: this.hoverStroke,
                    innerDotColor: this.innerDotColor,
                    textColor: this.textColor,
                }
            );
            opt.positionAt(0, i * this._spacing);

            const myIndex = i;
            opt.onClickInternal(() => this.handleOptionClick(myIndex));
            opt.onHoverInternal((hovering) => this.handleOptionHover(myIndex, hovering));

            this._options.push(opt);
        }
        this.refreshAll();
    }

    private handleOptionClick(index: number): void {
        if (this._selected === index) return; // no change
        this._selected = index;
        this.refreshAll();
        // raise events - itemRef carries an object with the index, label, and checked state
        // so consuming code knows BOTH that the state changed AND which n was checked.
        const payload = {
            index: index,
            label: this._labels[index],
            checked: true
        };
        const args = new EventArgs(this, null, payload);
        this.raise(args);
        if (this._onChangeCallback != null) {
            this._onChangeCallback(args);
        }
    }

    private handleOptionHover(index: number, hovering: boolean): void {
        if (this._options[index] != null) {
            this._options[index].setHover(hovering, this._selected === index);
        }
    }

    private refreshAll(): void {
        for (let i = 0; i < this._options.length; i++) {
            this._options[i].setSelected(i === this._selected);
        }
    }

    /* --------------------- state machine --------------------- */
    // The group widget itself isn't directly interactive - each child option handles
    // its own events. These are implemented to satisfy the abstract contract.
    idleupState(): void { }
    idledownState(): void { }
    pressedState(): void { }
    pressReleaseState(): void { }
    hoverState(): void { }
    hoverPressedState(): void { }
    pressedoutState(): void { }
    moveState(): void { }
    keyupState(keyEvent?: KeyboardEvent): void { }
}

/**
 * Internal helper class representing a single radio option (circle + label + event rect).
 * Not exported - it's an implementation detail of RadioButton.
 */
class RadioOption {
    private _group: G;
    private _circle: Circle;
    private _innerDot: Circle;
    private _label: Text;
    private _eventRect: Rect;
    private _radius: number;
    private _theme: any;
    private _isSelected: boolean = false;

    private _onClickInternal: () => void = () => {};
    private _onHoverInternal: (hovering: boolean) => void = () => {};

    constructor(parentGroup: G, labelText: string, fontSize: number, radius: number, theme: any) {
        this._radius = radius;
        this._theme = theme;
        this._group = parentGroup.group();

        this._circle = this._group.circle(radius * 2)
            .fill(theme.uncheckedFill)
            .stroke({ color: theme.uncheckedStroke, width: 2 });

        // inner dot - hidden when not selected
        this._innerDot = this._group.circle(radius)
            .fill(theme.innerDotColor)
            .opacity(0);

        this._label = this._group.text(labelText)
            .fill(theme.textColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: fontSize });

        // event rect covering the option row
        const lbBox = this._label.bbox();
        this._eventRect = this._group.rect((radius * 2) + 10 + lbBox.width, radius * 2 + 4)
            .opacity(0).attr('id', 0);

        this._eventRect.click(() => this._onClickInternal());
        this._eventRect.mouseover(() => this._onHoverInternal(true));
        this._eventRect.mouseout(() => this._onHoverInternal(false));
    }

    positionAt(x: number, y: number): void {
        this._circle.move(x, y);
        // inner dot centered on circle
        const cx = +this._circle.cx();
        const cy = +this._circle.cy();
        this._innerDot.center(cx, cy);
        // label to the right, vertically centered
        const lbBox = this._label.bbox();
        this._label.x(x + this._radius * 2 + 10);
        this._label.y(cy - lbBox.height / 2);
        // event rect aligned to row
        this._eventRect.move(x - 2, y - 2);
        this._eventRect.size(this._radius * 2 + 14 + lbBox.width, this._radius * 2 + 4);
    }

    setSelected(selected: boolean): void {
        this._isSelected = selected;
        if (selected) {
            this._circle.stroke({ color: this._theme.checkedStroke, width: 2.5 });
            this._innerDot.opacity(1);
        } else {
            this._circle.stroke({ color: this._theme.uncheckedStroke, width: 2 });
            this._innerDot.opacity(0);
        }
    }

    setLabelColor(color: string): void {
        this._theme.textColor = color;
        this._label.fill(color);
    }

    setHover(hovering: boolean, isSelected: boolean): void {
        if (hovering) {
            this._circle.stroke({
                color: isSelected ? this._theme.checkedStroke : this._theme.hoverStroke,
                width: 2.5
            });
        } else {
            this._circle.stroke({
                color: isSelected ? this._theme.checkedStroke : this._theme.uncheckedStroke,
                width: isSelected ? 2.5 : 2
            });
        }
    }

    onClickInternal(cb: () => void) { this._onClickInternal = cb; }
    onHoverInternal(cb: (hovering: boolean) => void) { this._onHoverInternal = cb; }

    destroy(): void {
        this._group.remove();
    }
}

export { RadioButton };

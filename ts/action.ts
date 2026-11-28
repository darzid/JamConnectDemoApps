export class ActionResult<T = unknown> {
  succeeded: boolean;
  output: T;

  constructor(succeeded: boolean, output: T) {
    this.succeeded = succeeded;
    this.output = output;
  }
}

export class OkActionResult<T = unknown> extends ActionResult<T> {
  constructor(output: T) {
    super(true, output);
  }
}

export class FailedActionResult extends ActionResult<unknown> {
  constructor(error: unknown) {
    super(false, error);
  }
}

export class Action<T = unknown> {
  id: string;
  actionContainer: HTMLElement;
  actionStatus: HTMLElement;
  actionOutputElements: NodeListOf<HTMLElement>;
  actionMethod: () => T | Promise<T>;

  constructor(id: string, actionMethod: () => T | Promise<T>) {
    this.id = id;
    const container = document.getElementById(id);
    if (!container) {
      throw new Error(`No action container found for id "${id}"`);
    }
    this.actionContainer = container;
    this.actionContainer.innerHTML =
      "<div class='action-status' style='display: none'></div>" + this.actionContainer.innerHTML;

    const statusEl = this.actionContainer.querySelector<HTMLElement>(".action-status");
    if (!statusEl) {
      throw new Error(`Failed to create .action-status element inside "${id}"`);
    }
    this.actionStatus = statusEl;
    this.actionStatus.style.display = "none";

    this.actionOutputElements = this.actionContainer.querySelectorAll<HTMLElement>(".action-output");
    this.actionOutputElements.forEach((element) => {
      element.style.opacity = "0.1";
    });
    this.actionMethod = actionMethod;
  }

  get actionDescription(): string {
    return this.actionContainer.title;
  }

  execute(): ActionResult<T | unknown> {
    this._showDescription();
    try {
      const output = this.actionMethod() as T;
      this._showSucceededAndHide();
      return new OkActionResult<T>(output);
    } catch (error) {
      this._showError(this.actionDescription, error);
      return new FailedActionResult(error);
    }
  }

  async executeAsync(): Promise<ActionResult<T | unknown>> {
    this._showDescription();
    try {
      const output = await this.actionMethod();
      this._showSucceededAndHide();
      return new OkActionResult<T>(output);
    } catch (error) {
      this._showError(this.actionDescription, error);
      return new FailedActionResult(error);
    }
  }

  private _showDescription(): void {
    this.actionStatus.style.display = "block";
    this.actionStatus.style.textAlign = "center";
    this.actionStatus.style.margin = "2pt";
    this.actionStatus.innerText = this.actionDescription;
    console.log(`Executing "${this.actionDescription}"`);
  }

  private _showSucceededAndHide(): void {
    this.actionStatus.style.backgroundColor = "darkgreen";
    this.actionStatus.style.border = "1pt solid green";
    this.actionStatus.style.color = "white";

    this.actionStatus.innerText = `${this.actionDescription} succeeded`;
    window.setTimeout(() => {
      this.actionStatus.innerText = "";
      this.actionStatus.style.display = "none";
    }, 5000);
    this.actionOutputElements.forEach((element) => {
      element.style.opacity = "1";
    });
  }

  private _showError(description: string, error: unknown): void {
    this.actionStatus.style.backgroundColor = "darkred";
    this.actionStatus.style.border = "1pt solid red";
    this.actionStatus.style.color = "white";

    this.actionStatus.innerHTML = `${description} failed<br>${String(error)}`;

    const stack = error instanceof Error ? error.stack : undefined;
    console.error(`${description} failed!`, error, stack);
  }
}

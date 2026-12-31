import { startTransition, type FormEvent } from "react";

/**
 * React form actions automatically reset the underlying form after a returned
 * result, even when that result describes a validation failure. This can clear
 * selects and checkboxes while keeping other inputs populated. Dispatch the
 * same action manually once hydrated so only explicit success code may reset it.
 */
export function preserveFormSubmit(
  event: FormEvent<HTMLFormElement>,
  dispatch: (data: FormData) => void,
) {
  event.preventDefault();
  const submitter = (event.nativeEvent as SubmitEvent).submitter;
  const data = new FormData(event.currentTarget, submitter);
  startTransition(() => dispatch(data));
}

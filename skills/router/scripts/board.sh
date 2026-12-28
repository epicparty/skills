#!/usr/bin/env bash
# Reads and moves the cards of a GitHub Project linked to this repository, with a single-select
# `Status` field. It resolves every id on each call: they change when a board is recreated.
# The gh token needs the `project` scope.
set -uo pipefail

usage() {
  cat >&2 <<'USAGE'
Set BOARD to the board's number, unless one open board is linked to this repository.

  BOARD=7 board.sh status <issue> <status>       move an issue's card to a status
  BOARD=7 board.sh idea <title> <body> <status>  save an idea as a draft; prints its item id
  board.sh show <issue>                          print the issue's state and its status on each board
USAGE
}

repo() { # prints "<owner> <name>"
  gh repo view --json owner,name --jq '"\(.owner.login) \(.name)"'
}

board() { # prints "<number> <project-id>": board $BOARD, or the one open board linked to this repo
  local owner name boards
  read -r owner name < <(repo)
  boards=$(gh api graphql -f query='
    query($o:String!,$r:String!){ repository(owner:$o,name:$r){
      projectsV2(first:20){ nodes{ number id closed } } } }' -f o="$owner" -f r="$name" \
    --jq '.data.repository.projectsV2.nodes[] | select(.closed==false) | "\(.number) \(.id)"') || return 1
  if [[ -n "${BOARD:-}" ]]; then
    grep "^$BOARD " <<<"$boards" ||
      { echo "board $BOARD is not an open project linked to this repo" >&2; return 1; }
  elif [[ -n "$boards" && $(wc -l <<<"$boards") -eq 1 ]]; then
    echo "$boards"
  else
    echo "no single open board linked to this repo: set BOARD from the Tracker setting" >&2
    return 1
  fi
}

board_option() { # board_option <project-number> <status-name>: prints "<field-id> <option-id>"
  local owner name ids
  read -r owner name < <(repo) || return 1
  ids=$(gh project field-list "$1" --owner "$owner" --format json \
    --jq ".fields[] | select(.name==\"Status\") | \"\(.id) \(.options[] | select(.name==\"$2\") | .id)\"") || return 1
  [[ -n "$ids" ]] || { echo "board $1 has no status named '$2'" >&2; return 1; }
  echo "$ids"
}

board_set() { # board_set <project-id> <item-id> <field-id> <option-id>
  gh api graphql -f query='
    mutation($p:ID!,$i:ID!,$f:ID!,$o:String!){
      updateProjectV2ItemFieldValue(input:{
        projectId:$p, itemId:$i, fieldId:$f, value:{singleSelectOptionId:$o}
      }){ projectV2Item{ id } }
    }' -f p="$1" -f i="$2" -f f="$3" -f o="$4" >/dev/null
}

board_item_status() { # board_item_status <item-id>
  gh api graphql -f query='
    query($i:ID!){ node(id:$i){ ... on ProjectV2Item {
      fieldValueByName(name:"Status"){ ... on ProjectV2ItemFieldSingleSelectValue { name } } } } }' \
    -f i="$1" --jq '.data.node.fieldValueByName.name'
}

board_status() { # board_status <issue-number> <status-name>
  local issue="$1" target="$2"
  local owner name number project_id field_id option_id item_id
  read -r owner name < <(repo)
  read -r number project_id < <(board) || return 1
  read -r field_id option_id < <(board_option "$number" "$target") || return 1

  item_id=$(gh api graphql -f query='
    query($o:String!,$r:String!,$n:Int!){
      repository(owner:$o,name:$r){ issue(number:$n){
        projectItems(first:10){ nodes{ id project{ id } } } } }
    }' -f o="$owner" -f r="$name" -F n="$issue" \
    --jq ".data.repository.issue.projectItems.nodes[] | select(.project.id==\"$project_id\") | .id") ||
    { echo "issue #$issue does not exist" >&2; return 1; }

  [[ -z "$item_id" ]] && { echo "issue #$issue is not on the board yet" >&2; return 1; }

  board_set "$project_id" "$item_id" "$field_id" "$option_id"
}

board_idea() { # board_idea <title> <body> <ideas-status-name>: prints the draft's item id
  local owner name number project_id field_id option_id item_id
  read -r owner name < <(repo)
  read -r number project_id < <(board) || return 1
  read -r field_id option_id < <(board_option "$number" "$3") || return 1
  item_id=$(gh project item-create "$number" --owner "$owner" \
    --title "$1" --body "$2" --format json --jq '.id') || return 1

  # An add automation may write Triage on the draft, asynchronously:
  # set Ideas until a re-read shows it held.
  for _ in 1 2 3; do
    board_set "$project_id" "$item_id" "$field_id" "$option_id"
    sleep 5
    [[ "$(board_item_status "$item_id")" == "$3" ]] && { echo "$item_id"; return 0; }
  done
  echo "draft $item_id did not stay in $3" >&2
  return 1
}

board_show() { # board_show <issue-number>: prints the issue's state, then "<board number> <status>" per card
  local owner name
  read -r owner name < <(repo)
  gh api graphql -f query='
    query($o:String!,$r:String!,$n:Int!){ repository(owner:$o,name:$r){ issue(number:$n){
      state projectItems(first:10){ nodes{ project{ number }
        fieldValueByName(name:"Status"){ ... on ProjectV2ItemFieldSingleSelectValue { name } } } } } } }' \
    -f o="$owner" -f r="$name" -F n="$1" \
    --jq '.data.repository.issue | .state, (.projectItems.nodes[] | "\(.project.number) \(.fieldValueByName.name // "no status")")'
}

case "${1:-} $#" in
  'status 3') board_status "$2" "$3" ;;
  'idea 4') board_idea "$2" "$3" "$4" ;;
  'show 2') board_show "$2" ;;
  *) usage; exit 2 ;;
esac
